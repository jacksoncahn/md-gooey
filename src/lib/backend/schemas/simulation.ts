// Copied from the API-Database-Test repo, which is the source of truth.
// Do not edit here: change it there, run its tests, then `npm run sync:frontend`.

import { z } from "zod";

export const simulationStatusSchema = z.enum([
  "paused",
  "running",
  "complete",
  "unknown",
]);

export const gromacsVersionSchema = z.enum(["gmx", "gmx_mpi"]);

export const forceFieldSchema = z.enum([
  "amber03",
  "amber94",
  "amber96",
  "amber99",
  "amber99sb",
  "amber99sb-ildn",
  "ambergs",
  "charmm27",
  "gromos43a1",
  "gromos43a2",
  "gromos45a3",
  "gromos53a5",
  "gromos53a6",
  "gromos54a7",
  "oplsaa",
]);

export const waterModelSchema = z.enum([
  "SPC216",
  "tip3p",
  "TIPS3P",
  "tip4p",
  "tip4pew",
  "tip5p",
  "tip5pe",
  "spc",
  "spce",
  "None",
]);

export const boxTypeSchema = z.enum([
  "cubic",
  "triclinic",
  "octahedron",
  "dodecahedron",
]);

export const equilibrationOptionsSchema = z.enum([
  "none",
  "nvt",
  "npt",
  "both",
]);

const forceFieldWaterModelMap: Record<
  z.infer<typeof forceFieldSchema>,
  readonly z.infer<typeof waterModelSchema>[]
> = {
  // The MD Gooey frontend offers amber03 with every water model.
  amber03: waterModelSchema.options,
  amber94: ["None", "spc", "spce", "tip3p", "tip4p", "tip4pew", "tip5p"],
  amber96: ["None", "spc", "spce", "tip3p", "tip4p", "tip4pew", "tip5p"],
  amber99: ["None", "spc", "spce", "tip3p", "tip4p", "tip4pew", "tip5p"],
  amber99sb: ["None", "spc", "spce", "tip3p", "tip4p", "tip4pew", "tip5p"],
  "amber99sb-ildn": [
    "None",
    "spc",
    "spce",
    "tip3p",
    "tip4p",
    "tip4pew",
    "tip5p",
  ],
  ambergs: ["None", "spc", "spce", "tip3p", "tip4p", "tip4pew", "tip5p"],
  charmm27: ["None", "tip3p", "tip4p", "TIPS3P", "tip5p", "spc", "spce"],
  gromos43a1: ["None", "spc", "spce"],
  gromos43a2: ["None", "spc", "spce"],
  gromos45a3: ["None", "spc", "spce"],
  gromos53a5: ["None", "spc", "spce"],
  gromos53a6: ["None", "spc", "spce"],
  gromos54a7: ["None", "spc", "spce"],
  oplsaa: [
    "None",
    "tip4p",
    "tip4pew",
    "tip3p",
    "tip5p",
    "tip5pe",
    "spc",
    "spce",
  ],
} as const;

// Settings may reach a future job runner, so free-text fields get strict
// formats or length limits. Keep these in sync with the CHECK constraints in
// migrations/003_write_functions.sql.
export const proteinIdSchema = z
  .string()
  .regex(/^[1-9][A-Za-z0-9]{3}$/, "Must be a 4-character PDB ID, e.g. 1ABC");

export const simNameSchema = z
  .string()
  .regex(
    /^[A-Za-z0-9 _.-]{1,100}$/,
    "Use 1-100 letters, numbers, spaces, hyphens, underscores, or periods",
  );

const proteinMetadataSchema = z
  .object({
    entryId: z.string().max(200),
    title: z.string().max(1000).nullable(),
    deposited_atom_count: z.number().int().nullable(),
    experimental_method: z.string().max(200).nullable(),
    molecular_weight: z.number().nullable(),
    pdbx_database_id_DOI: z.string().max(200).nullable(),
    citation_title: z.string().max(1000).nullable(),
    pdbx_keywords: z
      .array(z.string())
      .max(100)
      .refine((keywords) => keywords.join(",").length <= 10000, {
        message: "Keywords are too long",
      }),
    initial_release_date: z.string().max(50).nullable(),
    revision_date: z.string().max(50).nullable(),
  })
  .strict();

const simulationParamsFields = {
  gromacsVersion: gromacsVersionSchema,
  proteinId: proteinIdSchema,
  proteinMetadata: proteinMetadataSchema.nullable().optional(),
  cleanProtein: z.boolean(),
  forceField: forceFieldSchema,
  waterModel: waterModelSchema,
  boxType: boxTypeSchema,
  boxDistance: z.number().positive(),
  positiveIon: z.literal("NA"),
  negativeIon: z.literal("CL"),
  solventGroup: z.literal("SOL"),
  ionConcentration: z.number().nullable(),
  neutralizeSystem: z.boolean(),
  useGpu: z.boolean(),
  equilibrationOptions: equilibrationOptionsSchema,
  verificationParams: z
    .object({
      temperature: z.boolean(),
      pressure: z.boolean(),
      system_volume: z.boolean(),
    })
    .strict(),
  enableMaxIonsWarning: z.boolean(),
  maxIonWarnings: z.number().int().nullable(),
  enableMaxMinimizationWarning: z.boolean(),
  maxMinimizationWarnings: z.number().int().nullable(),
  enableMaxEquilibrationWarning: z.boolean(),
  maxEquilibrationWarnings: z.number().int().nullable(),
  enableRunSimulationWarning: z.boolean(),
  maxRunSimulationWarnings: z.number().int().nullable(),
};

// Draft fields may be omitted or null; present values follow the same rules.
function draftShape<T extends Record<string, z.ZodType>>(shape: T) {
  return Object.fromEntries(
    Object.entries(shape).map(([key, schema]) => [
      key,
      schema.nullable().optional(),
    ]),
  ) as { [K in keyof T]: z.ZodOptional<z.ZodNullable<T[K]>> };
}

function checkWaterModel(
  params: {
    forceField?: z.infer<typeof forceFieldSchema> | null;
    waterModel?: z.infer<typeof waterModelSchema> | null;
  },
  context: z.RefinementCtx,
) {
  if (
    params.forceField &&
    params.waterModel &&
    !forceFieldWaterModelMap[params.forceField].includes(params.waterModel)
  ) {
    context.addIssue({
      code: "custom",
      path: ["waterModel"],
      message: `${params.waterModel} is not supported with ${params.forceField}`,
    });
  }
}

// Every required setting is filled in; matches is_complete in the database.
export const simulationParamsSchema = z
  .object(simulationParamsFields)
  .strict()
  .superRefine(checkWaterModel);

// A saved draft: any subset of settings.
export const simulationParamsDraftSchema = z
  .object(draftShape(simulationParamsFields))
  .strict()
  .superRefine(checkWaterModel);

// Body for api.create_simulation, sent as { sim_name, settings }.
export const createSimulationSchema = z
  .object({
    simName: simNameSchema,
    simulation_params: simulationParamsDraftSchema,
  })
  .strict();

// changes for api.update_simulation: absent keys stay unchanged, null clears.
export const simulationChangesSchema = z
  .object({
    simName: simNameSchema.optional(),
    ...draftShape(simulationParamsFields),
  })
  .strict()
  .superRefine(checkWaterModel)
  .refine((changes) => Object.keys(changes).length > 0, {
    message: "At least one change must be supplied",
  });

export const simulationEditSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    changes: simulationChangesSchema,
  })
  .strict();

export type SimulationParamsInput = z.infer<typeof simulationParamsSchema>;
export type SimulationParamsDraftInput = z.infer<
  typeof simulationParamsDraftSchema
>;
export type CreateSimulationInput = z.infer<typeof createSimulationSchema>;
export type SimulationEditInput = z.infer<typeof simulationEditSchema>;
