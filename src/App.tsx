import { useCallback, useEffect, useState } from 'react';
import { getProfile, touchProfile } from './db';
import { ProfilesScreen } from './features/profiles/ProfilesScreen';
import { BoardScreen } from './features/board/BoardScreen';
import { ToastHost } from './components/Toast/ToastHost';
import {
  clearLastProfileId,
  getLastProfileId,
  setLastProfileId,
} from './utils/lastProfile';
import type { Id } from './types';

function App() {
  // undefined = comprobando el último perfil; null = pantalla de perfiles.
  const [profileId, setProfileId] = useState<Id | null | undefined>(undefined);

  // Al arrancar, reabre el último perfil si todavía existe.
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const lastId = getLastProfileId();
      const profile = lastId ? await getProfile(lastId) : undefined;
      if (cancelled) return;
      if (profile) {
        void touchProfile(profile.id);
        setProfileId(profile.id);
      } else {
        clearLastProfileId();
        setProfileId(null);
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const openProfile = useCallback((id: Id) => {
    void touchProfile(id);
    setLastProfileId(id);
    setProfileId(id);
  }, []);

  // Al volver a la lista se olvida el perfil: la próxima vez se verá la lista.
  const closeProfile = useCallback(() => {
    clearLastProfileId();
    setProfileId(null);
  }, []);

  let screen = null;
  if (profileId === null) screen = <ProfilesScreen onOpen={openProfile} />;
  else if (profileId !== undefined) {
    screen = <BoardScreen profileId={profileId} onExit={closeProfile} />;
  }

  return (
    <>
      {screen}
      <ToastHost />
    </>
  );
}

export default App;
