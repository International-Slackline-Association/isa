import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';


import { guideApi } from 'app/api/guide-api';
import { FeatureDrawMap } from 'app/components/Maps/FeatureDrawMap';
import { keep3dSearch } from 'app/components/Maps/Map3D/mode';
import { GuideEditCard } from 'app/pages/Create/Guide/GuideEditCard';
import { GuideDetailsForm } from 'app/pages/Create/Guide/types';
import { validateGuideFeatures } from 'app/pages/Create/Guide/validations';
import { Feature, FeatureCollection } from 'geojson';
import { FeatureFormLayout } from 'app/components/FeatureFormLayout';

export function GuideEditPage() {
  const { guideId } = useParams();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<Feature[]>([]);
  const [mapErrors, setMapErrors] = useState<string[]>([]);

  const { data: guideDetails } = guideApi.useGetGuideDetailsQuery(guideId!);

  const [updateGuide, { isLoading: isSaving, isSuccess: isSavedChanges }] =
    guideApi.useUpdateGuideMutation();

  useEffect(() => {
    if (isSavedChanges) {
      navigate({ pathname: `/guide/${guideId}`, search: keep3dSearch() });
    }
  }, [isSavedChanges]);

  useEffect(() => {
    const errors = validateGuideFeatures(features);
    if (errors.length > 0) {
      setMapErrors(errors);
      return;
    } else {
      setMapErrors([]);
    }
  }, [features]);

  useEffect(() => {
    if (guideDetails?.geoJson) {
      setFeatures(guideDetails.geoJson.features as Feature[]);
    }
  }, [guideDetails]);

  const saved = useMemo(() => guideDetails?.geoJson.features as Feature[] | undefined, [guideDetails]);

  const onDetailsSubmit = (values: GuideDetailsForm) => {
    const geoJson: FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };
    updateGuide({ id: guideId!, payload: { ...values, geoJson } });
  };

  return (
    <FeatureFormLayout
      drawing={{ noun: 'guide', features }}
      editing
      map={
        <FeatureDrawMap
          type="guide"
          features={features}
          onChange={setFeatures}
          saved={saved}
          hiddenId={guideId}
        />
      }
      form={
        <>
          {guideDetails && (
            <GuideEditCard
              mapChanged={JSON.stringify(features) !== JSON.stringify(guideDetails.geoJson.features)}
              mapErrors={features.length > 0 ? mapErrors : []}
              onSubmit={onDetailsSubmit}
              disableSubmit={features.length === 0 || mapErrors.length > 0}
              isSubmitting={isSaving}
              initialValues={{
                description: guideDetails.description,
                type: guideDetails.type,
                images: guideDetails.images,
              }}
            />
          )}
        </>
      }
    />
  );
}
