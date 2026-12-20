import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';


import { guideApi } from 'app/api/guide-api';
import { FeatureDrawMap } from 'app/components/Maps/FeatureDrawMap';
import { keep3dSearch } from 'app/components/Maps/Map3D/mode';
import { mapUrlSearchParams } from 'app/components/Maps/mapUtils';
import { Feature, FeatureCollection } from 'geojson';

import { GuideEditCard } from './GuideEditCard';
import { GuideDetailsForm } from './types';
import { validateGuideFeatures } from './validations';
import { FeatureFormLayout } from 'app/components/FeatureFormLayout';

export function CreateGuidePage() {

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<Feature[]>([]);
  const [mapErrors, setMapErrors] = useState<string[]>([]);

  const [createGuide, { isLoading: isSaving, data: createdGuide }] =
    guideApi.useCreateGuideMutation();

  useEffect(() => {
    if (createdGuide) {
      navigate({ pathname: `/guide/${createdGuide.id}`, search: keep3dSearch() });
    }
  }, [createdGuide]);

  useEffect(() => {
    const errors = validateGuideFeatures(features);
    if (errors.length > 0) {
      setMapErrors(errors);
      return;
    } else {
      setMapErrors([]);
    }
  }, [features]);


  const onDetailsSubmit = (values: GuideDetailsForm) => {
    const geoJson: FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };
    createGuide({ ...values, geoJson });
  };
  return (
    <FeatureFormLayout
      drawing={{ noun: 'guide', features }}
      map={
        <FeatureDrawMap
          type="guide"
          features={features}
          onChange={setFeatures}
          initialViewState={mapUrlSearchParams.parse(searchParams)}
        />
      }
      form={
        <>
          <GuideEditCard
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
