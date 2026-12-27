import type {MetadataRoute} from 'next';
import {privatePaths,siteOrigin} from '@/lib/institution/discovery';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:privatePaths},sitemap:[siteOrigin+'/sitemap/0.xml',siteOrigin+'/sitemap/1.xml',siteOrigin+'/sitemap/2.xml']};}
