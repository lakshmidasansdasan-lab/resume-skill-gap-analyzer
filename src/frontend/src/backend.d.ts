import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Time = bigint;
export interface SkillCategory {
    name: string;
    skills: Array<string>;
}
export interface AnalysisRecord {
    id: string;
    employabilityScore: bigint;
    recommendations: Array<string>;
    resumeSnippet: string;
    jobTitle: string;
    timestamp: Time;
    missingSkills: Array<string>;
    matchedSkills: Array<string>;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteAnalysisRecord(recordId: string): Promise<void>;
    getAnalysisRecords(): Promise<Array<AnalysisRecord>>;
    getCallerUserRole(): Promise<UserRole>;
    getSkillTaxonomy(): Promise<Array<SkillCategory>>;
    isCallerAdmin(): Promise<boolean>;
    saveAnalysisRecord(record: AnalysisRecord): Promise<void>;
}
