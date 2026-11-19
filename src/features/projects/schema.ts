import { z } from "zod";

import {
  ProjectsCreateProjectBody,
  projectsCreateProjectBodyCodeRegExp,
  ProjectsUpdateProjectBody,
} from "@/api/generated/zod/projects/projects.zod";
import {
  StudiesCreateStudyBody,
  studiesCreateStudyBodyNumberRegExp,
  StudiesUpdateStudyBody,
} from "@/api/generated/zod/studies/studies.zod";

const IDENTIFIER_HINT = "Letters, numbers, dots, dashes or underscores; no spaces; up to 40 characters.";

/** Backend rules, with a clear message for the code format (instead of "Invalid format"). */
export const projectCreateSchema = ProjectsCreateProjectBody.extend({
  code: z.string().trim().min(1, "Enter a project code").regex(projectsCreateProjectBodyCodeRegExp, IDENTIFIER_HINT),
});
export const projectUpdateSchema = ProjectsUpdateProjectBody;

export const studyCreateSchema = StudiesCreateStudyBody.extend({
  number: z.string().trim().min(1, "Enter the study number").regex(studiesCreateStudyBodyNumberRegExp, IDENTIFIER_HINT),
});
export const studyUpdateSchema = StudiesUpdateStudyBody;

export { IDENTIFIER_HINT };
