/**
 * Component registry: the `component:` name in script.yaml maps to one of these.
 * To add a reusable scene type: build it in src/components, add it here. That's it.
 */
import type React from 'react';
import { TitleCard } from './TitleCard';
import { HmiTiles } from './HmiTiles';
import { BulletList } from './BulletList';
import { DataTable, RegisterTable } from './DataTable';
import { FrameBytes } from './FrameBytes';
import { ByteOrder } from './ByteOrder';
import { BitField } from './BitField';
import { CodeBlock } from './CodeBlock';
import { Flowchart } from './Flowchart';
import { NetworkDiagram } from './NetworkDiagram';
import { TimingBar } from './TimingBar';
import { SplitCompare } from './SplitCompare';
import { CalcSteps } from './CalcSteps';

export const registry: Record<string, React.FC<any>> = {
  TitleCard, HmiTiles, BulletList, DataTable, RegisterTable, FrameBytes, ByteOrder,
  BitField, CodeBlock, Flowchart, NetworkDiagram, TimingBar, SplitCompare, CalcSteps,
};
