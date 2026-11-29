import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { DESTINATION_ID } from './data/nodes';
import { findRoutesToPerne } from './utils/pathfinding';
import {
  setSoundEnabled,
  unlockAudio,
  playThemeToggle,
  playLandmarkSound,
  playRouteSwitch,
  playCloseSoft,
} from './utils/sounds';
import { RouteMap } from './components/RouteMap';

export const App: React.FC = () => {
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  useEffect(() => {
    setSoundEnabled(soundOn);
  }, [soundOn]);

  // Unlock Web Audio on the very first user gesture (required by iOS Safari & Chrome)
  useEffect(() => {
    const onFirstGesture = () => unlockAudio();
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
    };
  }, []);

  const routes = useMemo(() => {
    if (!activeNodeId || activeNodeId === DESTINATION_ID) return [];
    return findRoutesToPerne(activeNodeId);
  }, [activeNodeId]);

  const handleSelectNode = (nodeId: string | null) => {
    if (nodeId) {
      playLandmarkSound(nodeId);
    } else if (activeNodeId) {
      playCloseSoft();
    }
    setActiveNodeId(nodeId);
    setSelectedRouteIndex(0);
  };

  const handleSelectRouteIndex = (index: number) => {
    if (index !== selectedRouteIndex) {
      playRouteSwitch();
    }
    setSelectedRouteIndex(index);
  };

  const handleToggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    playThemeToggle(next);
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) {
      playRouteSwitch();
    }
  };

  return (
    <div className="app-fullscreen">
      <header className="map-topbar">
        <a
          href="https://pernekshetra.com/contactus/"
          target="_blank"
          rel="noopener noreferrer"
          className="back-pill"
          title="Back to Perne Kshetra website"
        >
          <ChevronLeft size={16} />
          <span className="brand-name">Perne Kshetra</span>
          <span className="brand-badge">Route Map</span>
        </a>

        <div className="topbar-actions">
          <button
            type="button"
            className={`glass-pill icon-only ${!soundOn ? 'is-muted' : ''}`}
            onClick={handleToggleSound}
            title={soundOn ? 'Map sounds on (click to mute)' : 'Map sounds muted (click to enable)'}
            aria-label={soundOn ? 'Mute map sounds' : 'Enable map sounds'}
            aria-pressed={soundOn}
          >
            {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button
            type="button"
            className="glass-pill icon-only"
            onClick={handleToggleDark}
            title={darkMode ? 'Switch to daylight mode' : 'Toggle evening glow mode'}
            aria-label={darkMode ? 'Switch to daylight mode' : 'Toggle evening glow mode'}
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <RouteMap
        activeNodeId={activeNodeId}
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        onSelectNode={handleSelectNode}
        onSelectRouteIndex={handleSelectRouteIndex}
      />
    </div>
  );
};

export default App;
