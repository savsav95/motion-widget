import * as M0 from '../src/motionlib';
import { enliven, sceneReport } from '../src/enliven';
import * as X from '../src/exporter';
import * as D from '../src/director';
const M = { ...M0, enliven, sceneReport };
(window as any).M = M; (window as any).X = X; (window as any).D = D;
