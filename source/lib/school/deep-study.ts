import "server-only";
import { firstPrinciples } from "./studies/first-principles";
import { genesis } from "./studies/genesis";
import { john } from "./studies/john";
import { romans } from "./studies/romans";
import { rightlyDividing } from "./studies/rightly-dividing";
import { authorizedVersion } from "./studies/authorized-version";
import type { DeepStudy } from "./study-types";
const studies: Record<string,Record<string,DeepStudy>> = {"first-principles":firstPrinciples,genesis,john,romans,"rightly-dividing":rightlyDividing,"authorized-version":authorizedVersion};
export function findDeepStudy(courseId:string,lessonId:string){return studies[courseId]?.[lessonId];}
