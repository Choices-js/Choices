// eslint-disable-next-line import/no-cycle
import { ChoiceFull } from './choice-full';

export interface GroupFull {
  id: number;
  active: boolean;
  disabled: boolean;
  hidden?: boolean;
  label?: string;
  element?: HTMLOptGroupElement;
  groupEl?: HTMLElement;
  choices: ChoiceFull[];
}
