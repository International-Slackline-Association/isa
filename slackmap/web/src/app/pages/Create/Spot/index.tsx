import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';


import { spotApi } from 'app/api/spot-api';
import { FeatureDrawMap } from 'app/components/Maps/FeatureDrawMap';
import { keep3dSearch } from 'app/components/Maps/Map3D/mode';
import { mapUrlSearchParams } from 'app/components/Maps/mapUtils';
import { Feature, FeatureCollection } from 'geojson';

import { SpotEditCard } from './SpotEditCard';
import { SpotDetailsForm } from './types';
import { validateSpotFeatures } from './validations';
import { FeatureFormLayout } from 'app/components/FeatureFormLayout';

export function CreateSpotPage() {

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<Feature[]>([]);
  const [mapErrors, setMapErrors] = useState<string[]>([]);

  const [createSpot, { isLoading: isSaving, data: createdSpot }] =
    spotApi.useCreateSpotMutation();

  useEffect(() => {
    if (createdSpot) {
      navigate({ pathname: `/spot/${createdSpot.id}`, search: keep3dSearch() });
    }
  }, [createdSpot]);

  useEffect(() => {
    const errors = validateSpotFeatures(features);
    if (errors.length > 0) {
      setMapErrors(errors);
      return;
    } else {
      setMapErrors([]);
    }
  }, [features]);


  const onDetailsSubmit = (values: SpotDetailsForm) => {
    const geoJson: FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };
    createSpot({ ...values, geoJson });
  };
  return (
    <FeatureFormLayout
      drawing={{ noun: 'spot', features }}
      map={
        <FeatureDrawMap
          type="spot"
          features={features}
          onChange={setFeatures}
          initialViewState={mapUrlSearchParams.parse(searchParams)}
        />
      }
      form={
        <>
          <SpotEditCard
            mapChanged={features.length > 0}
            mapErrors={features.length > 0 ? mapErrors : []}
            onSubmit={onDetailsSubmit}
            disableSubmit={features.length === 0 || mapErrors.length > 0}
            isSubmitting={isSaving}
          />
        </>
      }
    />
  );
}
