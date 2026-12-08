import { z, type ZodErrorMap } from 'zod';

/**
 * Arabic for zod's built-in messages ("Required", "Number must be greater
 * than 0", …). Forms that pass their own message keep it; this covers the
 * rules that don't.
 */
export const arabicZodErrorMap: ZodErrorMap = (issue, context) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined' || issue.received === 'null')
        return { message: 'هذا الحقل مطلوب' };
      if (issue.expected === 'number' || issue.expected === 'integer')
        return { message: 'أدخل رقمًا' };
      return { message: 'القيمة غير صالحة' };
    case z.ZodIssueCode.too_small:
      if (issue.type === 'string') {
        return {
          message:
            Number(issue.minimum) <= 1
              ? 'هذا الحقل مطلوب'
              : `يجب ألا يقل عن ${issue.minimum} أحرف`,
        };
      }
      if (issue.type === 'number') {
        if (Number(issue.minimum) === 0 && !issue.inclusive)
          return { message: 'يجب أن يكون أكبر من صفر' };
        return {
          message: issue.inclusive
            ? `يجب ألا يقل عن ${issue.minimum}`
            : `يجب أن يكون أكبر من ${issue.minimum}`,
        };
      }
      if (issue.type === 'array')
        return { message: `اختر ${issue.minimum} على الأقل` };
      return { message: 'القيمة صغيرة جدًا' };
    case z.ZodIssueCode.too_big:
      if (issue.type === 'string')
        return { message: `يجب ألا يزيد عن ${issue.maximum} حرفًا` };
      if (issue.type === 'number') {
        return {
          message: issue.inclusive
            ? `يجب ألا يزيد عن ${issue.maximum}`
            : `يجب أن يكون أقل من ${issue.maximum}`,
        };
      }
      return { message: 'القيمة كبيرة جدًا' };
    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'email')
        return { message: 'أدخل بريدًا إلكترونيًا صحيحًا' };
      if (issue.validation === 'url') return { message: 'أدخل رابطًا صحيحًا' };
      return { message: 'الصيغة غير صحيحة' };
    case z.ZodIssueCode.invalid_enum_value:
      return { message: 'اختر قيمة من القائمة' };
    case z.ZodIssueCode.not_finite:
      return { message: 'أدخل رقمًا صحيحًا' };
    case z.ZodIssueCode.invalid_date:
      return { message: 'التاريخ غير صالح' };
    default:
      return {
        message:
          context.defaultError === 'Invalid input'
            ? 'القيمة غير صالحة'
            : context.defaultError,
      };
  }
};
