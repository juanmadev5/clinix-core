import { HttpUsersService } from './httpUsersService'
import type { UsersService } from './usersService'

export const usersService: UsersService = new HttpUsersService()

export type { UsersService } from './usersService'
