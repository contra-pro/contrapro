import {cookies} from "next/headers";
import {redirect} from 'next/navigation';
import {defaultLocale} from '../../i18n/locales';
export default async function Home(){
 const pref=(await cookies()).get("srs-language")?.value;
 redirect(`/${pref==="ar"||pref==="fr"?pref:defaultLocale}`);
}
