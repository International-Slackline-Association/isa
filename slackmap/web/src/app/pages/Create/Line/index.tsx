import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';


import { lineApi } from 'app/api/line-api';
import { FeatureDrawMap } from 'app/components/Maps/FeatureDrawMap';
import { keep3dSearch } from 'app/components/Maps/Map3D/mode';
import { mapUrlSearchParams } from 'app/components/Maps/mapUtils';
import { Feature, FeatureCollection } from 'geojson';

import { LineEditCard } from './LineEditCard';
import { LineDetailsForm } from './types';
import { validateLineFeatures } from './validations';
import { FeatureFormLayout } from 'app/components/FeatureFormLayout';

export function CreateLinePage() {

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<Feature[]>([]);
  const [enteredLength, setEnteredLength] = useState<number>();
  const [mapErrors, setMapErrors] = useState<string[]>([]);

  const [createLine, { isLoading: isSaving, data: createdLine }] =
    lineApi.useCreateLineMutation();

  useEffect(() => {
    if (createdLine) {
      navigate({ pathname: `/line/${createdLine.id}`, search: keep3dSearch() });
    }
  }, [createdLine]);

  useEffect(() => {
    const errors = validateLineFeatures(features);
    if (errors.length > 0) {
      setMapErrors(errors);
      return;
    } else {
      setMapErrors([]);
    }
  }, [features]);

  const onDetailsSubmit = (values: LineDetailsForm) => {
    const geoJson: FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };
    createLine({ ...values, geoJson });
  };
  return (
    <FeatureFormLayout
      drawing={{ noun: 'line', features }}
      map={
        <>
          <FeatureDrawMap
            type="line"
            features={features}
            onChange={setFeatures}
            enteredLength={enteredLength}
            initialViewState={mapUrlSearchParams.parse(searchParams)}
          />
        </>
      }
      form={
        <>
          <LineEditCard
            onLengthChange={setEnteredLength}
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
