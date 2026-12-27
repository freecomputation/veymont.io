import {siteOrigin} from '@/lib/institution/discovery';
export function GET(){return new Response('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[0,1,2].map(id=>'<sitemap><loc>'+siteOrigin+'/sitemap/'+id+'.xml</loc></sitemap>').join('')+'</sitemapindex>',{headers:{'Content-Type':'application/xml; charset=utf-8'}});}
