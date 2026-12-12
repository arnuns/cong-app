import { ElectronService } from 'ngx-electron';

export function printWorkingSiteReport(electron: ElectronService): void {
  if (!electron.isElectronApp) {
    return;
  }

  // Override Bootstrap's A3 page in this report window. Angular 8 rewrites @page in component styles.
  const style = document.createElement('style');
  style.media = 'print';
  style.textContent = '@page { size: A4 landscape; }';
  document.head.appendChild(style);

  setTimeout(() => electron.ipcRenderer.send('print-to-pdf-landscape'), 1000);
}
