import 'server-only';
import {researchData} from './specialist';
export type Reading={id:string;title:string;book:string;bookName:string;firstChapter:number;lastChapter:number;duration:number;reader:string;year:string;url:string;audioUrl:string;source:string;catalogueUrl:string;rights:string;transcriptStatus:string};
export const audioReadings=()=>researchData<Reading[]>('audio/readings.json');
