import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as eventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as fs from 'fs';
import * as path from 'path';
import { Annotations, Duration, RemovalPolicy, Size, Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import {
  applicationDataBucketName,
  certificates,
  dataAccess,
  domains,
  errorDigest,
  geonamesUsernameParameter,
  imagesBucketName,
  uploadsBucketName,
  isaUsers,
  apiScopeServer,
  apiScopes,
  isProd,
  namespace,
  passes,
  sesIdentityArn,
  sessionsTableName,
  slackmapAdminIsaId,
  stage,
  tableName,
  tableStreamArn,
  terrain,
  webDomain,
} from './config';

const projectRoot = path.join(__dirname, '../..');
const sessionPublicKey = fs.readFileSync(path.join(__dirname, '../session-public-key.pem'), 'utf8');
const serverRoot = path.join(projectRoot, 'server');
const termsLink = `<https://${webDomain}/terms>; rel="terms-of-service"`;
const sharpVersion: string = JSON.parse(
  fs.readFileSync(path.join(serverRoot, 'package.json'), 'utf8'),
).devDependencies.sharp;

export class AppStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const table = dynamodb.Table.fromTableAttributes(this, 'Table', {
      tableName,
      tableStreamArn,
      globalIndexes: ['GSI', 'GSI2', 'GSI3'],
      localIndexes: ['LSI', 'LSI2'],
    });
    const imagesBucket = s3.Bucket.fromBucketName(this, 'ImagesBucket', imagesBucketName);
    const applicationDataBucket = s3.Bucket.fromBucketName(
      this,
      'ApplicationDataBucket',
      applicationDataBucketName,
    );
    const cloudfrontCertificate = acm.Certificate.fromCertificateArn(
      this,
      'CloudFrontCertificate',
      certificates.cloudfront,
    );

    const environment = {
      NODE_OPTIONS: '--enable-source-maps --stack-trace-limit=1000',
      SLACKMAP_DOMAIN: webDomain,
      ...(isProd ? {} : { SLACKMAP_EMAIL_DISABLED: 'true' }),
      SLACKMAP_TABLE_NAME: tableName,
      ISA_USER_POOL_ID: isaUsers.userPoolId,
      APP_SCOPE_SERVER: apiScopeServer,
      SLACKMAP_CLIENT_ID: isaUsers.slackmapClientId,
      SLACKMAP_APPLICATION_DATA_S3_BUCKET: applicationDataBucketName,
      SLACKMAP_IMAGES_S3_BUCKET: imagesBucketName,
      SLACKMAP_UPLOADS_S3_BUCKET: uploadsBucketName,
      SLACKMAP_ADMIN_ISA_ID: slackmapAdminIsaId,
      ISA_USERS_API_URL: isaUsers.apiUrl,
      ISA_USERS_TOKEN_URL: isaUsers.tokenUrl,
      ISA_USERS_CLIENT_ID: isaUsers.serviceClientId,
      ISA_USERS_CLIENT_SECRET: ssm.StringParameter.valueForStringParameter(
        this,
        isaUsers.serviceClientSecretParameter,
      ),
      GEONAMES_API_USERNAME: ssm.StringParameter.valueForStringParameter(
        this,
        geonamesUsernameParameter,
      ),
    };
    const fn = (
      name: string,
      entry: string,
      timeout: Duration,
      extraBundling: Partial<nodejs.BundlingOptions> = {},
    ) =>
      new nodejs.NodejsFunction(this, name, {
        runtime: lambda.Runtime.NODEJS_24_X,
        handler: 'main',
        entry: path.join(serverRoot, entry),
        projectRoot,
        depsLockFilePath: path.join(projectRoot, 'pnpm-lock.yaml'),
        memorySize: 1024,
        timeout,
        environment,
        bundling: {
          sourceMap: true,
          target: 'node24',
          tsconfig: path.join(serverRoot, 'tsconfig.json'),
          externalModules: [],
          ...extraBundling,
        },
        logGroup: new logs.LogGroup(this, `${name}Logs`, {
          retention: logs.RetentionDays.SIX_MONTHS,
          removalPolicy: RemovalPolicy.DESTROY,
        }),
      });

    // sharp ships a native binary per platform, so it is installed for the Lambda's linux-x64.
    const withSharp: Partial<nodejs.BundlingOptions> = {
      externalModules: ['sharp'],
      commandHooks: {
        beforeBundling: () => [],
        beforeInstall: () => [],
        afterBundling: (_inputDir: string, outputDir: string) => [
          `npm install --prefix "${outputDir}" --no-save --no-package-lock --os=linux --cpu=x64 --libc=glibc sharp@${sharpVersion}`,
        ],
      },
    };
    const apiFunction = fn('ApiFunction', 'src/functions/api/handler.ts', Duration.seconds(29), withSharp);
    // Both measure lines on the terrain, which decodes the terrain tiles with sharp.
    const streamsFunction = fn(
      'StreamsFunction',
      'src/functions/ddb-streams/handler.ts',
      Duration.seconds(60),
      withSharp,
    );
    const cronFunction = fn('CronFunction', 'src/functions/cronJob/handler.ts', Duration.seconds(180), withSharp);
    for (const f of [streamsFunction, cronFunction]) f.addEnvironment('TERRAIN_TILES_URL', `https://${terrain.originHost}`);

    // LATEST: the items copied in before this stack existed must not replay their side effects.
    streamsFunction.addEventSource(
      new eventSources.DynamoEventSource(table, {
        startingPosition: lambda.StartingPosition.LATEST,
        batchSize: 10,
      }),
    );
    new events.Rule(this, 'WeeklyRefresh', {
      schedule: events.Schedule.cron({ minute: '0', hour: '2', weekDay: 'MON' }),
      targets: [new targets.LambdaFunction(cronFunction)],
    });
    new events.Rule(this, 'HourlyActivationStarts', {
      schedule: events.Schedule.rate(Duration.hours(1)),
      targets: [
        new targets.LambdaFunction(cronFunction, {
          event: events.RuleTargetInput.fromObject({ job: 'activationStarts' }),
        }),
      ],
    });

    // Disposable, so outside the data stack and without a stream.
    const sessionsTable = new dynamodb.Table(this, 'SessionsTable', {
      tableName: sessionsTableName,
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ddb_ttl',
      removalPolicy: RemovalPolicy.DESTROY,
    });
    sessionsTable.grantReadWriteData(apiFunction);

    const originSecret = ssm.StringParameter.valueForStringParameter(
      this,
      dataAccess.originSecretParameter,
    );
    const sessionPublicKeyResource = new cloudfront.PublicKey(this, 'SessionPublicKey', {
      encodedKey: sessionPublicKey,
    });
    const sessionKeyGroup = new cloudfront.KeyGroup(this, 'SessionKeyGroup', {
      items: [sessionPublicKeyResource],
    });
    const apiEnvironment = {
      SLACKMAP_SESSIONS_TABLE_NAME: sessionsTableName,
      DATA_ACCESS_ENFORCED: String(dataAccess.enforced),
      WEB_ORIGINS: dataAccess.webOrigins.join(','),
      ORIGIN_SECRET: originSecret,
      TURNSTILE_SECRET: ssm.StringParameter.valueForStringParameter(
        this,
        dataAccess.turnstileSecretParameter,
      ),
      SESSION_SIGNING_KEY: ssm.StringParameter.valueForStringParameter(
        this,
        dataAccess.signingKeyParameter,
      ),
      SESSION_PUBLIC_KEY: sessionPublicKey,
      PASS_SIGNING_KEY_PARAMETER: passes.signingKeyParameter,
      PASSES_PER_MONTH: String(passes.perMonth),
      SESSION_KEY_PAIR_ID: sessionPublicKeyResource.publicKeyId,
    };
    for (const [name, value] of Object.entries(apiEnvironment)) apiFunction.addEnvironment(name, value);
    apiFunction.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['ssm:GetParameter'],
        resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/${passes.signingKeyParameter}`],
      }),
    );

    for (const f of [apiFunction, streamsFunction, cronFunction]) {
      table.grantReadWriteData(f);
      imagesBucket.grantReadWrite(f);
      applicationDataBucket.grantReadWrite(f);
      if (isProd) {
        f.addToRolePolicy(
          new iam.PolicyStatement({ actions: ['ses:SendEmail'], resources: [sesIdentityArn] }),
        );
      }
    }

    const api = new apigateway.RestApi(this, 'Api', {
      restApiName: namespace,
      cloudWatchRole: false,
      endpointConfiguration: { types: [apigateway.EndpointType.REGIONAL] },
      minCompressionSize: Size.bytes(1024),
      deployOptions: { stageName: stage },
      defaultCorsPreflightOptions: {
        allowOrigins: dataAccess.webOrigins,
        allowCredentials: true,
        allowHeaders: [...apigateway.Cors.DEFAULT_HEADERS, 'X-Amz-User-Agent'],
      },
    });
    api.root.addResource('{proxy+}').addMethod('ANY', new apigateway.LambdaIntegration(apiFunction));
    new cognito.CfnUserPoolResourceServer(this, 'ApiScopeServer', {
      userPoolId: isaUsers.userPoolId,
      identifier: apiScopeServer,
      name: apiScopeServer,
      scopes: Object.entries(apiScopes).map(([scopeName, route]) => ({ scopeName, scopeDescription: route })),
    });
    // Only an access token carrying the endpoint's scope passes: a partner app's client, never a user.
    const appAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'AppAuthorizer', {
      cognitoUserPools: [cognito.UserPool.fromUserPoolId(this, 'IsaUserPool', isaUsers.userPoolId)],
    });
    for (const [scope, route] of Object.entries(apiScopes)) {
      const [method, resourcePath] = route.split(' ');
      api.root.resourceForPath(resourcePath).addMethod(method, new apigateway.LambdaIntegration(apiFunction), {
        authorizer: appAuthorizer,
        authorizationScopes: [`${apiScopeServer}/${scope}`],
      });
    }

    // Signed-in users upload pictures straight to the uploads bucket; the API resizes them into the
    // images bucket.
    const uploadsBucket = new s3.Bucket(this, 'UploadsBucket', {
      bucketName: uploadsBucketName,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      // Uploads are resized right away; what is left is never read again.
      lifecycleRules: [{ expiration: Duration.days(1) }],
      cors: [
        {
          allowedOrigins: [...dataAccess.webOrigins, 'http://localhost:5173'],
          // GET and DELETE: Amplify resumes and aborts multipart uploads of larger files.
          allowedMethods: [
            s3.HttpMethods.PUT,
            s3.HttpMethods.POST,
            s3.HttpMethods.GET,
            s3.HttpMethods.HEAD,
            s3.HttpMethods.DELETE,
          ],
          allowedHeaders: ['*'],
          exposedHeaders: ['ETag'],
          maxAge: 3000,
        },
      ],
    });
    uploadsBucket.grantRead(apiFunction);
    const uploadsIdentityPool = new cognito.CfnIdentityPool(this, 'UploadsIdentityPool', {
      identityPoolName: `${namespace.replace(/-/g, '_')}_uploads`,
      allowUnauthenticatedIdentities: false,
      cognitoIdentityProviders: [
        {
          clientId: isaUsers.slackmapClientId,
          providerName: `cognito-idp.${this.region}.amazonaws.com/${isaUsers.userPoolId}`,
        },
      ],
    });
    const uploadsRole = new iam.Role(this, 'UploadsRole', {
      assumedBy: new iam.FederatedPrincipal(
        'cognito-identity.amazonaws.com',
        {
          StringEquals: { 'cognito-identity.amazonaws.com:aud': uploadsIdentityPool.ref },
          'ForAnyValue:StringLike': { 'cognito-identity.amazonaws.com:amr': 'authenticated' },
        },
        'sts:AssumeRoleWithWebIdentity',
      ),
      inlinePolicies: {
        Uploads: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
              resources: [uploadsBucket.arnForObjects('public/*')],
            }),
          ],
        }),
      },
    });
    new cognito.CfnIdentityPoolRoleAttachment(this, 'UploadsRoleAttachment', {
      identityPoolId: uploadsIdentityPool.ref,
      roles: { authenticated: uploadsRole.roleArn },
    });

    const webBucket = new s3.Bucket(this, 'WebBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    const spaRewrite = new cloudfront.Function(this, 'SpaRewrite', {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(
        "function handler(event) { var r = event.request; if (r.uri.indexOf('.') === -1) { r.uri = '/index.html'; } return r; }",
      ),
    });
    const noindex = isProd
      ? undefined
      : new cloudfront.ResponseHeadersPolicy(this, 'NoindexResponseHeaders', {
          customHeadersBehavior: {
            customHeaders: [{ header: 'X-Robots-Tag', value: 'noindex', override: true }],
          },
        });
    // /line/x reaches the API as /page/line/x.
    const pageBehavior: cloudfront.BehaviorOptions = {
      responseHeadersPolicy: noindex,
      origin: new origins.RestApiOrigin(api, {
        originPath: `/${stage}/page`,
        customHeaders: { 'x-origin-secret': originSecret },
      }),
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      cachePolicy: new cloudfront.CachePolicy(this, 'PageCachePolicy', {
        minTtl: Duration.hours(1),
        defaultTtl: Duration.hours(1),
        maxTtl: Duration.hours(1),
        enableAcceptEncodingGzip: true,
        enableAcceptEncodingBrotli: true,
      }),
      originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
    };
    const webDistribution = new cloudfront.Distribution(this, 'WebDistribution', {
      defaultRootObject: 'index.html',
      domainNames: domains.web,
      certificate: cloudfrontCertificate,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(webBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        responseHeadersPolicy: noindex,
        functionAssociations: [
          { function: spaRewrite, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
        ],
      },
      additionalBehaviors: Object.fromEntries(
        [
          '/line/*',
          '/spot/*',
          '/guide/*',
          '/country/*',
          '/communities/group/*',
          '/communities/country/*',
          '/sitemap.xml',
        ].map((pattern) => [pattern, pageBehavior]),
      ),
      // The plain app when the API fails or has no page for a path, such as /line/x/edit.
      errorResponses: [404, 500, 502, 503, 504].map((httpStatus) => ({
        httpStatus,
        responseHttpStatus: 200,
        responsePagePath: '/index.html',
        ttl: Duration.seconds(10),
      })),
    });
    apiFunction.addEnvironment('SLACKMAP_WEB_S3_BUCKET', webBucket.bucketName);
    webBucket.grantRead(apiFunction);

    const webDist = path.join(projectRoot, 'web/dist');
    // Fixed names that browsers and installed apps read; a year in the cache would keep them on an old copy.
    const unhashed = ['index.html', 'manifest.json', 'favicon.ico', 'apple-touch-icon.png', 'icon-*.png'];
    const webAssets = new s3deploy.BucketDeployment(this, 'WebAssets', {
      sources: [s3deploy.Source.asset(webDist, { exclude: unhashed })],
      destinationBucket: webBucket,
      exclude: unhashed,
      cacheControl: [s3deploy.CacheControl.fromString('public, max-age=31536000')],
      memoryLimit: 1024,
    });
    const webIndex = new s3deploy.BucketDeployment(this, 'WebIndex', {
      sources: [s3deploy.Source.asset(webDist, { exclude: ['*', ...unhashed.map((name) => `!${name}`)] })],
      destinationBucket: webBucket,
      prune: false,
      cacheControl: [s3deploy.CacheControl.fromString('no-cache, no-store, must-revalidate')],
      distribution: webDistribution,
    });
    // index.html points at the hashed assets, so it may only go live after them.
    webIndex.node.addDependency(webAssets);

    // The buckets are imported, so CDK cannot add the read grant for their distributions itself.
    const publicRead = (name: string, bucket: s3.IBucket, distribution: cloudfront.Distribution) => {
      Annotations.of(distribution).acknowledgeWarning(
        '@aws-cdk/aws-cloudfront-origins:updateImportedBucketPolicyOac',
      );
      new s3.BucketPolicy(this, `${name}BucketPolicy`, { bucket }).document.addStatements(
        new iam.PolicyStatement({
          principals: [new iam.ServicePrincipal('cloudfront.amazonaws.com')],
          actions: ['s3:GetObject'],
          resources: [bucket.arnForObjects('*')],
          conditions: {
            StringEquals: {
              'AWS:SourceArn': `arn:aws:cloudfront::${this.account}:distribution/${distribution.distributionId}`,
            },
          },
        }),
        new iam.PolicyStatement({
          effect: iam.Effect.DENY,
          principals: [new iam.AnyPrincipal()],
          actions: ['s3:*'],
          resources: [bucket.bucketArn, bucket.arnForObjects('*')],
          conditions: { Bool: { 'aws:SecureTransport': 'false' } },
        }),
      );
    };

    const imagesDistribution = new cloudfront.Distribution(this, 'ImagesDistribution', {
      domainNames: [domains.images],
      certificate: cloudfrontCertificate,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(imagesBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
      },
    });
    publicRead('Images', imagesBucket, imagesDistribution);

    // The web app sends the session cookie with its requests, so the origins are named, not '*'.
    const dataResponseHeaders = new cloudfront.ResponseHeadersPolicy(this, 'DataResponseHeaders', {
      corsBehavior: {
        accessControlAllowOrigins: dataAccess.webOrigins,
        accessControlAllowCredentials: true,
        accessControlAllowHeaders: ['Content-Type'],
        accessControlAllowMethods: ['GET', 'HEAD'],
        accessControlMaxAge: Duration.minutes(10),
        originOverride: true,
      },
      customHeadersBehavior: {
        customHeaders: [{ header: 'Link', value: termsLink, override: true }],
      },
    });

    // The geojson is rewritten by the stream handler and the weekly job, so it is not cached; the web app
    // fetches it cross-origin.
    const dataDistribution = new cloudfront.Distribution(this, 'DataDistribution', {
      domainNames: [domains.data],
      certificate: cloudfrontCertificate,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(applicationDataBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        originRequestPolicy: cloudfront.OriginRequestPolicy.CORS_S3_ORIGIN,
        responseHeadersPolicy: dataResponseHeaders,
        compress: false,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
        trustedKeyGroups: dataAccess.enforced ? [sessionKeyGroup] : undefined,
      },
    });
    publicRead('ApplicationData', applicationDataBucket, dataDistribution);

    // The 3D map's terrain tiles. The Origin and Referer check is cheap and weak by choice: it stops other sites'
    // browsers, not scripts.
    const terrainOrigins = [...dataAccess.webOrigins, 'http://localhost:5173'];
    const terrainRefererCheck = new cloudfront.Function(this, 'TerrainRefererCheck', {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(
        `var allowed = ${JSON.stringify(terrainOrigins)};
function handler(event) {
  var h = event.request.headers;
  var origin = h.origin && h.origin.value;
  var referer = h.referer && h.referer.value;
  var ok = allowed.some(function (a) { return origin === a || (referer && referer.indexOf(a + '/') === 0); });
  return ok ? event.request : { statusCode: 403, statusDescription: 'Forbidden' };
}`,
      ),
    });
    new cloudfront.Distribution(this, 'TerrainDistribution', {
      domainNames: [domains.terrain],
      certificate: cloudfrontCertificate,
      defaultBehavior: {
        origin: new origins.HttpOrigin(terrain.originHost, { protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
        compress: false,
        cachePolicy: new cloudfront.CachePolicy(this, 'TerrainCachePolicy', {
          minTtl: Duration.days(30),
          defaultTtl: Duration.days(365),
          maxTtl: Duration.days(365),
        }),
        responseHeadersPolicy: new cloudfront.ResponseHeadersPolicy(this, 'TerrainResponseHeaders', {
          corsBehavior: {
            accessControlAllowOrigins: terrainOrigins,
            accessControlAllowCredentials: false,
            accessControlAllowHeaders: ['*'],
            accessControlAllowMethods: ['GET', 'HEAD'],
            accessControlMaxAge: Duration.days(1),
            originOverride: true,
          },
          customHeadersBehavior: {
            customHeaders: [{ header: 'Cache-Control', value: 'public, max-age=604800', override: true }],
          },
        }),
        functionAssociations: [
          { function: terrainRefererCheck, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
        ],
      },
      errorResponses: [{ httpStatus: 404, ttl: Duration.minutes(5) }],
    });

    // In front of the API so each request carries the viewer's country and network.
    new cloudfront.Distribution(this, 'ApiDistribution', {
      domainNames: [domains.api],
      certificate: cloudfrontCertificate,
      defaultBehavior: {
        origin: new origins.RestApiOrigin(api, { customHeaders: { 'x-origin-secret': originSecret } }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
        cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        compress: false,
      },
    });

    if (!isProd) return;
    const githubOidcProvider = `arn:aws:iam::${this.account}:oidc-provider/token.actions.githubusercontent.com`;
    new iam.Role(this, 'ErrorDigestRole', {
      roleName: errorDigest.roleName,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.FederatedPrincipal(
        githubOidcProvider,
        {
          StringEquals: {
            'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
            'token.actions.githubusercontent.com:sub': errorDigest.subject,
          },
        },
        'sts:AssumeRoleWithWebIdentity',
      ),
      inlinePolicies: {
        ReadLogs: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ['logs:StartQuery'],
              resources: [`arn:aws:logs:${this.region}:${this.account}:log-group:${namespace}-app-*`],
            }),
            new iam.PolicyStatement({
              actions: ['logs:GetQueryResults', 'logs:DescribeLogGroups'],
              resources: ['*'],
            }),
          ],
        }),
      },
    });
  }
}
