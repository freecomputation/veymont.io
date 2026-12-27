import {defineConfig} from 'drizzle-kit';
export default defineConfig({dialect:'sqlite',schema:'./db/school-schema.ts',out:'./drizzle'});
