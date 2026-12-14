import { describe, expect, it } from 'vitest';
import { vehicleMakerById } from '../brands/makers.js';
import { vehicleKind } from '../transit/vehicles.js';
import {
  COLLECTION_MODELS,
  collectionModelForKind,
  collectionPaintFor,
  collectionModel,
} from './collection.js';

describe('the vehicle collection', () => {
  it('has the first three: a car, a superbike and a scooter', () => {
    expect(COLLECTION_MODELS.map((model) => model.form).sort()).toEqual([
      'car',
      'motorcycle',
      'scooter',
    ]);
  });

  it('gives every model to one of the fixed makers, in a segment that maker builds', () => {
    for (const model of COLLECTION_MODELS) {
      const maker = vehicleMakerById(model.makerId);
      expect(maker, model.id).toBeDefined();
      expect(model.id.startsWith(`${model.makerId}-`), model.id).toBe(true);
      expect(maker?.segments, model.id).toContain(model.segment);
      expect(maker?.wheels, model.id).toBe(model.form === 'car' ? 'four' : 'two');
    }
  });

  it('keeps each model within 8% of the footprint of the kind it plays as', () => {
    for (const model of COLLECTION_MODELS) {
      const kind = vehicleKind(model.playsAs);
      expect(Math.abs(model.size.length / kind.length - 1), model.id).toBeLessThanOrEqual(0.08);
      if (model.form === 'car') {
        expect(Math.abs(model.size.width / kind.width - 1), model.id).toBeLessThanOrEqual(0.08);
      }
      expect(kind.wheels, model.id).toBe(model.form === 'car' ? 4 : 2);
    }
  });

  it('has one model at most for each kind, until the garage carries a model id', () => {
    const kinds = COLLECTION_MODELS.map((model) => model.playsAs);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const model of COLLECTION_MODELS)
      expect(collectionModelForKind(model.playsAs)).toBe(model);
    expect(collectionModelForKind('coach')).toBeUndefined();
    expect(collectionModel('nobody-nothing')).toBeUndefined();
  });

  it('charges what the kind charges, in whole minor units', () => {
    for (const model of COLLECTION_MODELS) {
      expect(Number.isInteger(model.priceMinor)).toBe(true);
      expect(model.priceMinor, model.id).toBe(vehicleKind(model.playsAs).priceMinor);
    }
  });

  it('puts the seat between the axles and above the road', () => {
    for (const model of COLLECTION_MODELS) {
      const { seatDriver, doorDriver } = model.anchors;
      expect(Math.abs(seatDriver.z), model.id).toBeLessThan(model.wheelbase / 2);
      expect(seatDriver.y, model.id).toBeGreaterThan(0.3);
      expect(seatDriver.y, model.id).toBeLessThan(model.size.height);
      expect(doorDriver.y, model.id).toBe(0);
      expect(doorDriver.x, model.id).toBeGreaterThan(model.size.width / 2);
    }
  });

  it('writes every line and paint name short', () => {
    for (const model of COLLECTION_MODELS) {
      expect(model.line.split(/\s+/).length, model.id).toBeLessThanOrEqual(12);
      expect(model.paints.length, model.id).toBeGreaterThanOrEqual(3);
      for (const paint of model.paints) {
        expect(paint.name.split(/\s+/).length).toBeLessThanOrEqual(3);
        expect(paint.colour).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('draws a garage colour in a paint the maker offers', () => {
    for (const model of COLLECTION_MODELS) {
      const kind = vehicleKind(model.playsAs);
      const seen = new Set<string>();
      for (const colour of kind.colours) {
        const paint = collectionPaintFor(model, kind.colours, colour);
        expect(model.paints).toContain(paint);
        seen.add(paint.id);
      }
      expect(seen.size, model.id).toBe(Math.min(kind.colours.length, model.paints.length));
    }
  });
});
