import { ClassNames } from '../interfaces/class-names';
import { PassedElementType } from '../interfaces/passed-element-type';
export default class Dropdown {
    element: HTMLElement;
    type: PassedElementType;
    classNames: ClassNames;
    isActive: boolean;
    _anchor: HTMLElement | null;
    _input: HTMLElement | null;
    _isFlipped: boolean;
    _listeners: AbortController | null;
    constructor({ element, type, classNames, anchor, input, }: {
        element: HTMLElement;
        type: PassedElementType;
        classNames: ClassNames;
        anchor?: HTMLElement | null;
        input?: HTMLElement | null;
    });
    /**
     * Show dropdown to user by adding active state class
     */
    show(): this;
    /**
     * Hide dropdown from user
     */
    hide(): this;
    place(isFlipped?: boolean): void;
    _getInputTop(): number | undefined;
    _attach(edge: number, isAbove: boolean, maxHeight: number): void;
}
