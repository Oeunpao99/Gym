export type FieldType = 'text' | 'number' | 'money' | 'date' | 'select' | 'checkbox' | 'textarea' | 'image'

export interface FieldSchema {
  key: string
  label: string
  type: FieldType
  options?: string[]
  readOnly?: boolean
  required?: boolean
  /** An emptied number field is saved as null instead of 0. */
  nullable?: boolean
  /** Initial value when adding a new record. */
  defaultValue?: unknown
  /** Load select options from another entity's records, using `valueKey` of each. */
  optionsFrom?: { apiPath: string; valueKey: string }
  /** Table only: show the picture stored under this key in front of the value. */
  photoKey?: string
  /** Table only: hidden when the screen is too narrow for every column. Still in the edit form. */
  optional?: boolean
}

export interface EntitySchema {
  key: string
  title: string
  singular: string
  apiPath: string
  columns: FieldSchema[]
  formFields: FieldSchema[]
  /** What else happens on delete, shown before confirming. */
  deleteNote?: string
}

export const entitySchemas: Record<string, EntitySchema> = {
  packages: {
    key: 'packages',
    title: 'Packages',
    singular: 'package',
    deleteNote: 'Members who bought it keep their hours. This cannot be undone.',
    apiPath: '/api/membership-types',
    columns: [
      { key: 'name', label: 'Package', type: 'text' },
      { key: 'hours', label: 'Hours', type: 'number' },
      { key: 'price', label: 'Price', type: 'money' },
      { key: 'description', label: 'Description', type: 'text' },
    ],
    formFields: [
      { key: 'name', label: 'Package name (for example 100 Hours)', type: 'text', required: true },
      { key: 'hours', label: 'Hours', type: 'number', nullable: true, required: true },
      { key: 'price', label: 'Price ($)', type: 'money', nullable: true, required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  branches: {
    key: 'branches',
    title: 'Branches',
    singular: 'branch',
    apiPath: '/api/branches',
    columns: [
      { key: 'code', label: 'Code', type: 'text' },
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'address', label: 'Address', type: 'text' },
      { key: 'phone', label: 'Phone', type: 'text' },
    ],
    formFields: [
      { key: 'code', label: 'Code', type: 'text' },
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'address', label: 'Address', type: 'text' },
      { key: 'phone', label: 'Phone', type: 'text' },
    ],
  },
  trainers: {
    key: 'trainers',
    title: 'Trainers',
    singular: 'trainer',
    deleteNote: 'Their members stay, but will have no trainer. This cannot be undone.',
    apiPath: '/api/trainers',
    columns: [
      { key: 'name', label: 'Name', type: 'text', photoKey: 'photo_url' },
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'email', label: 'Email', type: 'text', optional: true },
      { key: 'specialty', label: 'Specialty', type: 'text' },
      { key: 'branch', label: 'Branch', type: 'text', optional: true },
      { key: 'hire_date', label: 'Hire Date', type: 'date', optional: true },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    formFields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'specialty', label: 'Specialty', type: 'text' },
      {
        key: 'branch',
        label: 'Branch',
        type: 'select',
        required: true,
        optionsFrom: { apiPath: '/api/branches', valueKey: 'name' },
      },
      { key: 'hire_date', label: 'Hire Date', type: 'date' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        required: true,
        options: ['Active', 'Inactive'],
        defaultValue: 'Active',
      },
      { key: 'photo_url', label: 'Photo', type: 'image' },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  promotions: {
    key: 'promotions',
    title: 'Promotions',
    singular: 'promotion',
    apiPath: '/api/promotions',
    columns: [
      { key: 'promotion_code', label: 'Code', type: 'text' },
      { key: 'promotion_name', label: 'Name', type: 'text' },
      { key: 'extra_duration_value', label: 'Bonus hours', type: 'number' },
      { key: 'package_price', label: 'Special price', type: 'money' },
      { key: 'applicable_membership_type', label: 'Only for', type: 'text', optional: true },
      { key: 'usage_limit', label: 'Usage limit', type: 'number', optional: true },
      { key: 'used_count', label: 'Used', type: 'number' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    formFields: [
      { key: 'promotion_code', label: 'Code (leave empty to create one)', type: 'text' },
      { key: 'promotion_name', label: 'Name', type: 'text', required: true },
      { key: 'extra_duration_value', label: 'Bonus hours', type: 'number', defaultValue: 0 },
      {
        key: 'package_price',
        label: 'Special price (leave empty for the normal price)',
        type: 'money',
        nullable: true,
      },
      { key: 'applicable_membership_type', label: 'Only for this package (leave empty for all)', type: 'text' },
      { key: 'usage_limit', label: 'Usage limit (0 for no limit)', type: 'number', defaultValue: 0 },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        required: true,
        options: ['Active', 'Inactive', 'Expired'],
        defaultValue: 'Active',
      },
      { key: 'start_date', label: 'Start Date', type: 'date' },
      { key: 'end_date', label: 'End Date', type: 'date' },
    ],
  },
}
