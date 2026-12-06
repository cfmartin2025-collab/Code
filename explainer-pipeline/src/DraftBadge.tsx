/** Transparent overlay stamped on draft builds (open VERIFY items). Applied at assembly, so it never dirties the scene cache. */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { theme } from '../theme/theme';
import { useFonts } from './engine/fonts';

export const DraftBadge: React.FC<{ count: number }> = ({ count }) => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: 'transparent' }}>
      <div style={{ position: 'absolute', top: 24, right: 24, padding: '8px 16px', borderRadius: 8, background: 'rgba(255,92,92,0.85)', color: '#fff', fontFamily: theme.font.mono, fontWeight: 800, fontSize: 22, letterSpacing: 1 }}>
        DRAFT · {count} UNVERIFIED
      </div>
    </AbsoluteFill>
  );
};
