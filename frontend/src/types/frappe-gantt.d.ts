declare global {
  interface Window {
    Gantt: {
      new (
        container: HTMLElement,
        tasks: any[],
        options: {
          view_mode?: 'Day' | 'Week' | 'Month';
          bar_height?: number;
          padding?: number;
          custom_popup_html?: (task: any) => string;
          on_date_change?: (task: any, start: Date, end: Date) => void;
        }
      ): {
        zoomIn(): void;
        zoomOut(): void;
        change_view_mode(mode: string): void;
      };
    };
    ganttInstance?: {
      change_view_mode(mode: string): void;
      // Ajoutez d'autres méthodes si nécessaires
    };
  }
}

export {};