import { Role } from '@prisma/client';
import Joi from 'joi';
import { END_TIME_PATTERN, START_TIME_PATTERN } from '../lib/workHours';
import { createResourceIdSchema } from './base';

export type RoleCreateInput = Pick<Role, 'name' | 'description'>;
export type RoleUpdateInput = Partial<RoleCreateInput>;

export interface RoleWithUsers extends Role {
  users: {
    id: number;
    email: string;
    name: string | null;
  }[];
}

export const createRoleSchema = Joi.object({
  name: Joi.string().min(2).max(50).required().messages({
    'string.base': 'Name must be a text',
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name must be at least {#limit} characters long',
    'string.max': 'Name cannot be more than {#limit} characters long',
    'any.required': 'Name is required',
  }),
  description: Joi.string().max(200).allow(null).messages({
    'string.base': 'Description must be a text',
    'string.max': 'Description cannot be more than {#limit} characters long',
  }),
});

export const updateRoleSchema = Joi.object({
  name: Joi.string().min(2).max(50).messages({
    'string.base': 'Name must be a text',
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name must be at least {#limit} characters long',
    'string.max': 'Name cannot be more than {#limit} characters long',
  }),
  description: Joi.string().max(200).allow(null).messages({
    'string.base': 'Description must be a text',
    'string.max': 'Description cannot be more than {#limit} characters long',
  }),
})
  .min(1)
  .messages({
    'object.min': 'At least one field must be provided for update',
  });

export const roleIdSchema = createResourceIdSchema('Role');

export interface RoleWorkHoursInput {
  enabled: boolean;
  windows: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }[];
}

const workHourWindowSchema = Joi.object({
  dayOfWeek: Joi.number().integer().min(1).max(7).required().messages({
    'number.base': 'Hari harus berupa angka 1 (Senin) sampai 7 (Minggu)',
    'number.integer': 'Hari harus berupa angka 1 (Senin) sampai 7 (Minggu)',
    'number.min': 'Hari harus berupa angka 1 (Senin) sampai 7 (Minggu)',
    'number.max': 'Hari harus berupa angka 1 (Senin) sampai 7 (Minggu)',
    'any.required': 'Hari wajib diisi',
  }),
  startTime: Joi.string().pattern(START_TIME_PATTERN).required().messages({
    'string.base': 'Jam mulai harus berupa teks',
    'string.empty': 'Jam mulai wajib diisi',
    'string.pattern.base': 'Jam mulai harus berformat HH:mm (00:00 - 23:59)',
    'any.required': 'Jam mulai wajib diisi',
  }),
  endTime: Joi.string().pattern(END_TIME_PATTERN).required().messages({
    'string.base': 'Jam selesai harus berupa teks',
    'string.empty': 'Jam selesai wajib diisi',
    'string.pattern.base': 'Jam selesai harus berformat HH:mm (00:00 - 24:00)',
    'any.required': 'Jam selesai wajib diisi',
  }),
});

export const updateRoleWorkHoursSchema = Joi.object({
  enabled: Joi.boolean().required().messages({
    'boolean.base': 'Status pembatasan jam kerja harus berupa boolean',
    'any.required': 'Status pembatasan jam kerja wajib diisi',
  }),
  windows: Joi.array()
    .items(workHourWindowSchema)
    .max(70)
    .required()
    .when('enabled', {
      is: true,
      then: Joi.array().min(1),
    })
    .messages({
      'array.base': 'Jam kerja harus berupa daftar',
      'array.min':
        'Tambahkan minimal satu jam kerja, atau nonaktifkan pembatasan jam kerja agar peran bisa akses kapan saja',
      'array.max': 'Jam kerja tidak boleh lebih dari {#limit} baris',
      'any.required': 'Jam kerja wajib diisi',
    }),
});
