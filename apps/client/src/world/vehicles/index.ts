/** Hero vehicles: the contract's client entry point. */

export {
  AT_REST,
  adoptVehicle,
  buildStandIn,
  buildVehicle,
  leanFor,
  loadVehicle,
  poseVehicle,
  type AdoptReport,
  type BuildOptions,
  type VehiclePose,
} from './vehicle.ts';
export {
  disposeVehicle,
  measureVehicle,
  setPaint,
  setVehicleEnvironment,
  type BuiltVehicle,
  type VehicleCost,
  type VehicleTier,
} from './build/tree.ts';
export { seatFrameOf, worldOf, type PlanarPose } from './seat.ts';
export { HeroVehicles, fleetOnly, splitOwned } from './HeroVehicles.tsx';
