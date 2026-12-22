/** Whether the timetable is open. The top bar and the dock both open it. */

import { create } from 'zustand';

export const useMenu = create<{ readonly open: boolean }>(() => ({ open: false }));

export function setMenu(open: boolean): void {
  useMenu.setState({ open });
}
