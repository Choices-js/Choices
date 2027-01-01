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
    _onAnchorLeave: () => void;
    _visibility: IntersectionObserver | null;
    _frame: number | null;
    _layout: string;
    constructor({ element, type, classNames, anchor, input, onAnchorLeave, }: {
        element: HTMLElement;
        type: PassedElementType;
        classNames: ClassNames;
        anchor?: HTMLElement | null;
        input?: HTMLElement | null;
        onAnchorLeave?: () => void;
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
    _follow(): void;
    _watchVisibility(): void;
    _getInputTop(originTop: number): number | undefined;
    _getOrigin(): DOMRect;
    _attach(edge: number, isAbove: boolean, maxHeight: number): void;
}
