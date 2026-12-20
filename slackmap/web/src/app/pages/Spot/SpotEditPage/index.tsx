import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';


import { spotApi } from 'app/api/spot-api';
import { FeatureDrawMap } from 'app/components/Maps/FeatureDrawMap';
import { keep3dSearch } from 'app/components/Maps/Map3D/mode';
import { SpotEditCard } from 'app/pages/Create/Spot/SpotEditCard';
import { SpotDetailsForm } from 'app/pages/Create/Spot/types';
import { validateSpotFeatures } from 'app/pages/Create/Spot/validations';
import { Feature, FeatureCollection } from 'geojson';
import { FeatureFormLayout } from 'app/components/FeatureFormLayout';

export function SpotEditPage() {
  const { spotId } = useParams();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<Feature[]>([]);
  const [mapErrors, setMapErrors] = useState<string[]>([]);

  const { data: spotDetails } = spotApi.useGetSpotDetailsQuery(spotId!);

  const [updateSpot, { isLoading: isSaving, isSuccess: isSavedChanges }] =
    spotApi.useUpdateSpotMutation();

  useEffect(() => {
    if (isSavedChanges) {
      navigate({ pathname: `/spot/${spotId}`, search: keep3dSearch() });
    }
  }, [isSavedChanges]);

  useEffect(() => {
    const errors = validateSpotFeatures(features);
    if (errors.length > 0) {
      setMapErrors(errors);
      return;
    } else {
      setMapErrors([]);
    }
  }, [features]);

  useEffect(() => {
    if (spotDetails) {
      setFeatures(spotDetails.geoJson.features as Feature[]);
    }
  }, [spotDetails]);

  const saved = useMemo(() => spotDetails?.geoJson.features as Feature[] | undefined, [spotDetails]);

  const onDetailsSubmit = (values: SpotDetailsForm) => {
    const geoJson: FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };
    updateSpot({ id: spotId!, payload: { ...values, geoJson } });
  };

  return (
    <FeatureFormLayout
      drawing={{ noun: 'spot', features }}
      editing
      map={
        <FeatureDrawMap
          type="spot"
          features={features}
          onChange={setFeatures}
          saved={saved}
          hiddenId={spotId}
        />
      }
      form={
        <>
          {spotDetails && (
            <SpotEditCard
              mapChanged={JSON.stringify(features) !== JSON.stringify(spotDetails.geoJson.features)}
              mapErrors={features.length > 0 ? mapErrors : []}
              onSubmit={onDetailsSubmit}
              disableSubmit={features.length === 0 || mapErrors.length > 0}
              isSubmitting={isSaving}
              initialValues={{
                accessInfo: spotDetails.accessInfo,
                description: spotDetails.description,
                types: spotDetails.types,
                name: spotDetails.name,
                contactInfo: spotDetails.contactInfo,
                extraInfo: spotDetails.extraInfo,
                restrictionInfo: spotDetails.restrictionInfo,
                restrictionLevel: spotDetails.restrictionLevel,
                images: spotDetails.images,
              }}
            />
          )}
        </>
      }
    />
  );
}
