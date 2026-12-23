import { type FieldHook, ValidationError } from 'payload'

/**
 * Names the field when its value is taken. Payload does it by the error code of a unique index, but
 * D1 errors have no code, and the editor would see "Something went wrong". The index stays: it also
 * covers two saves at the same moment.
 */
export const refuseTaken: FieldHook<{ id: number }> = async ({
  collection,
  field,
  originalDoc,
  req,
  value,
}) => {
  if (!collection || !value || !('name' in field) || !field.name) return value as unknown

  const { totalDocs } = await req.payload.count({
    collection: collection.slug,
    where: { [field.name]: { equals: value }, id: { not_equals: originalDoc?.id ?? 0 } },
    req,
  })
  if (totalDocs > 0) {
    const errors = [{ path: field.name, message: req.t('error:valueMustBeUnique') }]
    throw new ValidationError({ collection: collection.slug, errors }, req.t)
  }
  return value as unknown
}
