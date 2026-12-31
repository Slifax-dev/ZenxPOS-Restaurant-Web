// User form rules, the same as the mobile app's.
export const validateUser = (values, editing) => {
  const errors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const { password } = values
  const discount = values.discount.trim()
  if (name.length < 3 || name.length > 100) errors.name = 'Enter a full name with 3-100 characters.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) errors.email = 'Enter a valid email address.'
  if (!/^[6-9][0-9]{9}$/.test(values.mobile)) errors.mobile = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'
  if ((!editing || password) && !password.trim()) errors.password = 'Enter a password.'
  else if (password && (password.length < 8 || password.length > 72)) errors.password = 'Password must be 8-72 characters.'
  if (!values.roleId) errors.roleId = 'Select a role.'
  if (!discount || !(Number(discount) >= 0 && Number(discount) <= 100)) errors.maxDiscountPercentage = 'Enter a percentage from 0 to 100.'
  return errors
}

export const userPayload = (values, record) => ({
  name: values.name.trim(),
  email: values.email.trim().toLowerCase(),
  mobile: values.mobile,
  // Blank on edit keeps the current password.
  password: record && !values.password ? null : values.password,
  roleId: Number(values.roleId),
  maxDiscountPercentage: Number(values.discount),
  status: values.active ? 1 : 0,
  ...(record ? { id: record.id } : {}),
})
