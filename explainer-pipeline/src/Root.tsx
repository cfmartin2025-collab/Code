import React from 'react';
import { Composition } from 'remotion';
import { theme } from '../theme/theme';
import { Scene } from './engine/Scene';
import { Thumbnail } from './Thumbnail';
import { DraftBadge } from './DraftBadge';
import type { SceneTimeline, ThumbnailProps } from './types';

// Default props let `npm run studio` open without the pipeline.
const demo: SceneTimeline = {
  id: 'demo', index: 1, title: '', kicker: '', component: 'ByteOrder',
  props: { value: 1250, units: 'PSI', steps: [{}, { bytes: true }, { registers: true }, { orders: 4, pick: 'CDAB', correct: 'ABCD' }] },
  mascot: [{ step: 3, mood: 'judging', say: 'Pick one.' }],
  fps: theme.video.fps, durationInFrames: 240, stepStarts: [0, 30, 60, 90], captions: [], burnCaptions: false,
};

export const Root: React.FC = () => (
  <>
    <Composition
      id="Scene"
      component={Scene as React.FC<any>}
      width={theme.video.width}
      height={theme.video.height}
      fps={theme.video.fps}
      durationInFrames={240}
      defaultProps={demo as any}
      calculateMetadata={({ props }) => { const p = props as unknown as SceneTimeline; return { durationInFrames: p.durationInFrames, fps: p.fps }; }}
    />
    <Composition
      id="Thumbnail"
      component={Thumbnail as React.FC<any>}
      width={1280}
      height={720}
      fps={30}
      durationInFrames={1}
      defaultProps={{ headline: '40001|≠|0', sub: 'MODBUS GOTCHAS', badge: 'EP 01', mood: 'alarmed' } satisfies ThumbnailProps as any}
    />
    <Composition id="DraftBadge" component={DraftBadge as React.FC<any>} width={theme.video.width} height={theme.video.height} fps={30} durationInFrames={1} defaultProps={{ count: 3 }} />
  </>
);
