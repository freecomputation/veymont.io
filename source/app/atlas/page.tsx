import {AtlasResearch,type Land,type Journey,type MapPlace} from '@/components/institution/atlas-research';
import {researchData} from '@/lib/institution/specialist';
export const metadata={title:'Biblical Atlas & Journeys'};
export default async function Page(){const [places,land,journeys]=await Promise.all([researchData<MapPlace[]>('atlas/compact.json'),researchData<Land>('atlas/land-compact.json'),researchData<Journey[]>('atlas/journeys.json')]);return <AtlasResearch places={places} land={land} journeys={journeys}/>;}
