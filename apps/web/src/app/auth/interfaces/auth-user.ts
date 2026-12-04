export interface AuthUser {
 id:string; name:string; email:string; role:'ADMIN'|'CLIENTE'; emailVerified:boolean; createdAt:string;
 person:{id:string;name:string;lastName:string|null;phone:string|null;document:string|null;birthDate:string|null;residence:string|null};
}
