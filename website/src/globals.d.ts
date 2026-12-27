/** Set at build time in angular.json: true for `npm start` and tests, false for `npm run start:service` and builds. */
declare const USE_MOCK_API: boolean;

/** Det Fælles Designsystem comes without types: only what the website uses of it. */
declare module 'dkfds' {
  export const datePicker: {
    /** Makes a date picker of each .date-picker in the element, and listens to it. */
    on(root: HTMLElement): void;
    off(root: HTMLElement): void;
  };
}
