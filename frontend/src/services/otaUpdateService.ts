export interface OTAUpdateStatus {
  isChecking: boolean;
  updateAvailable: boolean;
  isCritical: boolean;
  version: string;
  releaseNotes?: string;
  downloadProgress: number; // 0 to 1
  isReadyToRestart: boolean;
}

type UpdateListener = (status: OTAUpdateStatus) => void;

class OTAUpdateManager {
  private status: OTAUpdateStatus = {
    isChecking: false,
    updateAvailable: false,
    isCritical: false,
    version: '1.0.0',
    downloadProgress: 0,
    isReadyToRestart: false,
  };

  private listeners: Set<UpdateListener> = new Set();

  subscribe(listener: UpdateListener) {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn({ ...this.status }));
  }

  // Simulate checking for a normal or critical update from server
  async checkForUpdates(): Promise<OTAUpdateStatus> {
    this.status.isChecking = true;
    this.notify();

    await new Promise((res) => setTimeout(res, 800));

    this.status.isChecking = false;
    this.notify();
    return this.status;
  }

  // Trigger simulated Normal update (silent background download, banner appears)
  triggerMockUpdate(isCritical: boolean = false, version: string = '1.0.1') {
    this.status = {
      isChecking: false,
      updateAvailable: true,
      isCritical,
      version,
      releaseNotes: isCritical
        ? 'CRITICAL HOTFIX: Fixed attendance formula synchronization.'
        : 'Improved swipe gesture responsiveness and card animation.',
      downloadProgress: 0.1,
      isReadyToRestart: false,
    };
    this.notify();

    // Simulate progress
    const interval = setInterval(() => {
      if (this.status.downloadProgress >= 1) {
        clearInterval(interval);
        this.status.downloadProgress = 1;
        this.status.isReadyToRestart = true;
        this.notify();
      } else {
        this.status.downloadProgress = Math.min(1, this.status.downloadProgress + (isCritical ? 0.35 : 0.2));
        this.notify();
      }
    }, isCritical ? 250 : 400);
  }

  dismissUpdate() {
    this.status.updateAvailable = false;
    this.notify();
  }

  restartApp() {
    // In production, Updates.reloadAsync() from expo-updates is called
    this.status = {
      isChecking: false,
      updateAvailable: false,
      isCritical: false,
      version: this.status.version,
      downloadProgress: 0,
      isReadyToRestart: false,
    };
    this.notify();
  }
}

export const otaUpdateManager = new OTAUpdateManager();
