import type { Trainer, TrainerStudents } from '../types'
import { apiClient } from './client'

export function getTrainer(id: number) {
  return apiClient.get<Trainer>(`/api/trainers/${id}`).then((r) => r.data)
}

export function getTrainerStudents(id: number) {
  return apiClient.get<TrainerStudents>(`/api/trainers/${id}/students`).then((r) => r.data)
}
