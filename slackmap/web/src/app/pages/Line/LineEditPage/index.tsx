import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';


import { lineApi } from 'app/api/line-api';
import { FeatureDrawMap } from 'app/components/Maps/FeatureDrawMap';
import { keep3dSearch } from 'app/components/Maps/Map3D/mode';
import { LineEditCard } from 'app/pages/Create/Line/LineEditCard';
import { LineDetailsForm } from 'app/pages/Create/Line/types';
import { validateLineFeatures } from 'app/pages/Create/Line/validations';
import { Feature, FeatureCollection } from 'geojson';
import { FeatureFormLayout } from 'app/components/FeatureFormLayout';

export function LineEditPage() {
  const { lineId } = useParams();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<Feature[]>([]);
  const [enteredLength, setEnteredLength] = useState<number>();
  const [mapErrors, setMapErrors] = useState<string[]>([]);

  const { data: lineDetails } = lineApi.useGetLineDetailsQuery(lineId!);

  const [updateLine, { isLoading: isSaving, isSuccess: isSavedChanges }] =
    lineApi.useUpdateLineMutation();

  useEffect(() => {
    if (isSavedChanges) {
      navigate({ pathname: `/line/${lineId}`, search: keep3dSearch() });
    }
  }, [isSavedChanges]);

  useEffect(() => {
    const errors = validateLineFeatures(features);
    if (errors.length > 0) {
      setMapErrors(errors);
      return;
    } else {
      setMapErrors([]);
    }
  }, [features]);

  useEffect(() => {
    if (lineDetails?.geoJson) {
      setFeatures(lineDetails.geoJson.features as Feature[]);
    }
  }, [lineDetails]);

  const saved = useMemo(() => lineDetails?.geoJson.features as Feature[] | undefined, [lineDetails]);

  const onDetailsSubmit = (values: LineDetailsForm) => {
    const geoJson: FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };
    updateLine({ id: lineId!, payload: { ...values, geoJson } });
  };

  return (
    <FeatureFormLayout
      drawing={{ noun: 'line', features }}
      editing
      map={
        <>
          <FeatureDrawMap
            type="line"
            features={features}
            onChange={setFeatures}
            saved={saved}
            enteredLength={enteredLength}
            hiddenId={lineId}
          />
        </>
      }
      form={
        <>
          {lineDetails && (
            <LineEditCard
              onLengthChange={setEnteredLength}
              mapChanged={JSON.stringify(features) !== JSON.stringify(lineDetails.geoJson.features)}
              mapErrors={features.length > 0 ? mapErrors : []}
              onSubmit={onDetailsSubmit}
              disableSubmit={features.length === 0 || mapErrors.length > 0}
              isSubmitting={isSaving}
              initialValues={{
                isMeasured: lineDetails.isMeasured || false,
                accessInfo: lineDetails.accessInfo,
                description: lineDetails.description,
                name: lineDetails.name,
                anchorsInfo: lineDetails.anchorsInfo,
                contactInfo: lineDetails.contactInfo,
                extraInfo: lineDetails.extraInfo,
                gearInfo: lineDetails.gearInfo,
                length: lineDetails.length,
                height: lineDetails.height,
                restrictionInfo: lineDetails.restrictionInfo,
                restrictionLevel: lineDetails.restrictionLevel,
                type: lineDetails.type,
                anchorImages: lineDetails.anchorImages,
                images: lineDetails.images,
              }}
            />
          )}
        </>
      }
    />
  );
}
