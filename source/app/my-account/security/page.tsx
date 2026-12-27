import {redirect} from 'next/navigation';
import {getSchoolUser} from '@/lib/school/auth';
import {AccountSecurity} from '@/components/school/security';
export const metadata={title:'Account security',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function Page(){if(!await getSchoolUser())redirect('/sign-in?return_to=%2Fmy-account%2Fsecurity');return <AccountSecurity/>;}
