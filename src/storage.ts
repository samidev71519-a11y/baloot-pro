import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { LEGACY_KEY, MATCH_KEY, newMatch, restore, type Match } from './match';

// Serialize writes so that a slow earlier edit cannot replace a newer round.
let pending = Promise.resolve();
export function useMatchStorage() {
  const [match, setMatch] = useState<Match | null>(null);
  const [status, setStatus] = useState<'saved' | 'blocked' | 'failed'>('saved');
  const blocked = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await pending;
        const raw = await AsyncStorage.getItem(MATCH_KEY) ?? await AsyncStorage.getItem(LEGACY_KEY);
        const restored = restore(raw);
        if (active) setMatch(restored);
      } catch {
        if (!active) return;
        // Preserve data we could not read. Only a confirmed reset permits replacement.
        blocked.current = true;
        setStatus('blocked');
        setMatch(newMatch());
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!match || blocked.current) return;
    let current = true;
    pending = pending.then(async () => {
      try {
        await AsyncStorage.setItem(MATCH_KEY, JSON.stringify(match));
        if (current) setStatus('saved');
      } catch {
        if (current) setStatus('failed');
      }
    });
    return () => { current = false; };
  }, [match]);

  function update(next: Match, confirmedReset = false) {
    if (confirmedReset) blocked.current = false;
    setMatch(next);
  }
  return { match, update, status };
}
