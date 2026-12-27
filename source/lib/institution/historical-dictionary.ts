import 'server-only';
import {researchData} from './specialist';
export type HistoricalWord={id:string;term:string;partOfSpeech:string;leaf:number;start:number};
export const historicalWords=()=>researchData<HistoricalWord[]>('dictionary/historical-index.json');
