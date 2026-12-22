/**
 * Whether anybody else has been asked into the flat. The store that knows
 * (`net/play/playStore.ts`) says so here, so what only needs the answer (the
 * purse, the map, the first morning) does not have to load the network.
 */

let ask: () => boolean = () => false;

/** Says who knows. The last one asked wins: there is one such store. */
export function companyKnownBy(knows: () => boolean): void {
  ask = knows;
}

export function inCompany(): boolean {
  return ask();
}
