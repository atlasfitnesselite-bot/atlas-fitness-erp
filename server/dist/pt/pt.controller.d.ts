import { PtService } from './pt.service';
import { BookSessionDto, CreateFitnessPlanDto, CreateMeasurementDto, CreateCommissionDto, CompleteSessionDto } from './dto/pt.dto';
export declare class PtController {
    private readonly ptService;
    constructor(ptService: PtService);
    getSessions(): Promise<({
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
        };
        trainer: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    })[]>;
    createSession(dto: BookSessionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    }>;
    bookSession(dto: BookSessionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    }>;
    getFitnessPlans(memberId?: string): Promise<({
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    })[]>;
    createFitnessPlan(dto: CreateFitnessPlanDto): Promise<({
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    }) | {
        emailSent: boolean;
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    } | {
        emailSent: boolean;
        emailError: any;
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    }>;
    updateFitnessPlan(id: string, dto: any): Promise<({
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    }) | {
        emailSent: boolean;
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    } | {
        emailSent: boolean;
        emailError: any;
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    }>;
    deleteFitnessPlan(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: string;
        content: string;
        trainerId: string;
        memberId: string;
        title: string;
    }>;
    emailFitnessPlan(id: string): Promise<{
        sent: boolean;
        toEmail: string;
    }>;
    updateSessionStatus(id: string, status: string, notes?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    }>;
    completeSession(sessionId: string, dto: CompleteSessionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    }>;
    updateSessionNotes(id: string, notes: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    }>;
    updateSessionFeedback(id: string, clientFeedback: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        date: Date;
        startTime: string;
        endTime: string;
        duration: number | null;
        trainerId: string;
        memberId: string;
        exercisesCompleted: string | null;
        intensity: string | null;
        clientFeedback: string | null;
        signatureUrl: string | null;
    }>;
    getTrainerStats(req: {
        user?: {
            id?: string;
            roles?: string[];
        };
    }, trainerId?: string): Promise<{
        completedSessions: number;
        cancelledSessions: number;
        upcomingSessions: number;
        totalClients: number;
        totalEarnings: number;
        performanceScore: number;
        sessionsThisMonth: number;
    }>;
    getTrainerDashboard(req: {
        user?: {
            id?: string;
        };
    }, trainerId?: string, month?: string): Promise<{
        trainer: {
            id: string;
            employeeId: string;
            name: string;
            email: string;
        };
        todayAttendance: {
            id: string;
            date: Date;
            clockIn: Date | null;
            clockOut: Date | null;
            workingHours: number;
            status: string;
        } | null;
        assignedClients: {
            assignmentId: string;
            memberId: string;
            memberCode: string;
            memberName: string;
            mobile: string;
            packageName: string;
            sessionsTotal: number;
            sessionsRemaining: number;
            slotStart: string | null;
            slotEnd: string | null;
            slotLocked: boolean;
            todayDone: boolean;
            todaySessionId: string | null;
        }[];
        completedSessions: number;
        missedSessions: number;
        revenueGenerated: number;
        commissionEarned: number;
        monthlyReport: {
            month: string;
            daysPresent: number;
            totalWorkedHours: number;
            completedSessions: number;
            totalTrainingMinutes: number;
            totalTrainingHours: number;
            clientBreakdown: {
                memberId: string;
                memberCode: string;
                memberName: string;
                sessionsCount: number;
                totalMinutes: number;
                dates: string[];
            }[];
            attendanceLog: {
                id: string;
                date: Date;
                clockIn: Date | null;
                clockOut: Date | null;
                workingHours: number;
                status: string;
            }[];
        };
    }>;
    toggleTodayDone(req: {
        user?: {
            id?: string;
        };
    }, body: {
        memberId: string;
        done: boolean;
        startTime?: string;
        notes?: string;
        trainerId?: string;
    }): Promise<{
        done: boolean;
        alreadyDone: boolean;
        session: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            notes: string | null;
            date: Date;
            startTime: string;
            endTime: string;
            duration: number | null;
            trainerId: string;
            memberId: string;
            exercisesCompleted: string | null;
            intensity: string | null;
            clientFeedback: string | null;
            signatureUrl: string | null;
        };
    } | {
        done: boolean;
        session: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            notes: string | null;
            date: Date;
            startTime: string;
            endTime: string;
            duration: number | null;
            trainerId: string;
            memberId: string;
            exercisesCompleted: string | null;
            intensity: string | null;
            clientFeedback: string | null;
            signatureUrl: string | null;
        };
        alreadyDone?: undefined;
    } | {
        done: boolean;
        alreadyDone?: undefined;
        session?: undefined;
    }>;
    getMonthlyPtReport(req: {
        user?: {
            id?: string;
            roles?: string[];
        };
    }, month?: string, trainerId?: string): Promise<{
        month: string;
        reports: {
            trainerId: any;
            employeeCode: any;
            trainerName: string;
            email: any;
            mobile: any;
            assignedClientsCount: number;
            daysPresent: number;
            totalWorkedHours: number;
            completedSessions: number;
            totalTrainingMinutes: number;
            totalTrainingHours: number;
            commissionEarned: number;
            clientBreakdown: {
                memberId: string;
                memberCode: string;
                memberName: string;
                sessionsCount: number;
                totalMinutes: number;
                dates: string[];
            }[];
        }[];
    }>;
    getMemberProfile(memberId: string): Promise<{
        member: {
            fitnessAssessment: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                memberId: string;
                fitnessGoal: string | null;
                bodyFatPercentage: number | null;
                muscleMass: number | null;
                visceralFat: number | null;
                bmr: number | null;
                tdee: number | null;
            } | null;
        } & {
            id: string;
            gstNumber: string | null;
            email: string | null;
            createdAt: Date;
            updatedAt: Date;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            gender: string | null;
            dateOfBirth: Date | null;
            bloodGroup: string | null;
            maritalStatus: string | null;
            nationality: string | null;
            mobile: string;
            joiningDate: Date;
            status: string;
            branch: string | null;
            aadhaarNumber: string | null;
            panNumber: string | null;
            memberId: string;
            accessCardId: string | null;
            occupation: string | null;
            altMobile: string | null;
            passportNumber: string | null;
            height: string | null;
            weight: string | null;
            workoutType: string | null;
        };
        ptPackages: ({
            trainer: {
                id: string;
                email: string;
                userId: string | null;
                createdAt: Date;
                updatedAt: Date;
                employeeId: string;
                firstName: string;
                lastName: string;
                profilePicture: string | null;
                gender: string | null;
                dateOfBirth: Date | null;
                bloodGroup: string | null;
                maritalStatus: string | null;
                nationality: string | null;
                mobile: string | null;
                departmentId: string | null;
                designationId: string | null;
                employmentTypeId: string | null;
                joiningDate: Date;
                probationEnd: Date | null;
                confirmationDate: Date | null;
                managerId: string | null;
                workLocation: string | null;
                status: string;
                hashedPin: string | null;
            } | null;
            package: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                price: number;
                numberOfSessions: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            trainerId: string | null;
            memberId: string;
            packageId: string;
            sessionsTotal: number;
            sessionsRemaining: number;
            preferredSlotStart: string | null;
            preferredSlotEnd: string | null;
            slotLocked: boolean;
            expiryDate: Date;
        })[];
        fitnessPlans: ({
            trainer: {
                id: string;
                email: string;
                userId: string | null;
                createdAt: Date;
                updatedAt: Date;
                employeeId: string;
                firstName: string;
                lastName: string;
                profilePicture: string | null;
                gender: string | null;
                dateOfBirth: Date | null;
                bloodGroup: string | null;
                maritalStatus: string | null;
                nationality: string | null;
                mobile: string | null;
                departmentId: string | null;
                designationId: string | null;
                employmentTypeId: string | null;
                joiningDate: Date;
                probationEnd: Date | null;
                confirmationDate: Date | null;
                managerId: string | null;
                workLocation: string | null;
                status: string;
                hashedPin: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            type: string;
            content: string;
            trainerId: string;
            memberId: string;
            title: string;
        })[];
        measurements: {
            id: string;
            date: Date;
            memberId: string;
            chest: number | null;
            waist: number | null;
            hip: number | null;
            neck: number | null;
            biceps: number | null;
            forearm: number | null;
            thigh: number | null;
            calf: number | null;
        }[];
        fitnessAssessment: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            memberId: string;
            fitnessGoal: string | null;
            bodyFatPercentage: number | null;
            muscleMass: number | null;
            visceralFat: number | null;
            bmr: number | null;
            tdee: number | null;
        } | null;
        progressPhotos: {
            id: string;
            date: Date;
            memberId: string;
            photoUrl: string;
        }[];
        ptSessions: ({
            trainer: {
                id: string;
                email: string;
                userId: string | null;
                createdAt: Date;
                updatedAt: Date;
                employeeId: string;
                firstName: string;
                lastName: string;
                profilePicture: string | null;
                gender: string | null;
                dateOfBirth: Date | null;
                bloodGroup: string | null;
                maritalStatus: string | null;
                nationality: string | null;
                mobile: string | null;
                departmentId: string | null;
                designationId: string | null;
                employmentTypeId: string | null;
                joiningDate: Date;
                probationEnd: Date | null;
                confirmationDate: Date | null;
                managerId: string | null;
                workLocation: string | null;
                status: string;
                hashedPin: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            notes: string | null;
            date: Date;
            startTime: string;
            endTime: string;
            duration: number | null;
            trainerId: string;
            memberId: string;
            exercisesCompleted: string | null;
            intensity: string | null;
            clientFeedback: string | null;
            signatureUrl: string | null;
        })[];
    }>;
    getMemberProgress(memberId: string): Promise<{
        latestAssessment: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            memberId: string;
            fitnessGoal: string | null;
            bodyFatPercentage: number | null;
            muscleMass: number | null;
            visceralFat: number | null;
            bmr: number | null;
            tdee: number | null;
        } | null;
        measurements: {
            id: string;
            date: Date;
            memberId: string;
            chest: number | null;
            waist: number | null;
            hip: number | null;
            neck: number | null;
            biceps: number | null;
            forearm: number | null;
            thigh: number | null;
            calf: number | null;
        }[];
        sessionHistory: ({
            trainer: {
                id: string;
                firstName: string;
                lastName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            notes: string | null;
            date: Date;
            startTime: string;
            endTime: string;
            duration: number | null;
            trainerId: string;
            memberId: string;
            exercisesCompleted: string | null;
            intensity: string | null;
            clientFeedback: string | null;
            signatureUrl: string | null;
        })[];
        activePlans: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            type: string;
            content: string;
            trainerId: string;
            memberId: string;
            title: string;
        }[];
        progressPhotos: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            notes: string | null;
            type: string;
            date: Date;
            trainerId: string | null;
            memberId: string;
            photoUrl: string;
        }[];
    }>;
    addMeasurement(memberId: string, dto: CreateMeasurementDto): Promise<{
        id: string;
        date: Date;
        memberId: string;
        chest: number | null;
        waist: number | null;
        hip: number | null;
        neck: number | null;
        biceps: number | null;
        forearm: number | null;
        thigh: number | null;
        calf: number | null;
    }>;
    addProgressPhotoUrl(memberId: string, photoUrl: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        type: string;
        date: Date;
        trainerId: string | null;
        memberId: string;
        photoUrl: string;
    }>;
    uploadProgressPhoto(memberId: string, file: Express.Multer.File): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        type: string;
        date: Date;
        trainerId: string | null;
        memberId: string;
        photoUrl: string;
    }>;
    getMyCommission(req: {
        user?: {
            id?: string;
            roles?: string[];
        };
    }, trainerId?: string): Promise<{
        commissions: ({
            trainer: {
                id: string;
                email: string;
                userId: string | null;
                employeeId: string;
                firstName: string;
                lastName: string;
                mobile: string | null;
                status: string;
            };
        } & {
            month: number | null;
            year: number | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            trainerId: string;
            sourceId: string;
            amount: number;
        })[];
        summary: {
            totalEarned: number;
            totalPending: number;
            totalPaid: number;
        };
    }>;
    getCommission(trainerId: string): Promise<{
        commissions: ({
            trainer: {
                id: string;
                email: string;
                userId: string | null;
                employeeId: string;
                firstName: string;
                lastName: string;
                mobile: string | null;
                status: string;
            };
        } & {
            month: number | null;
            year: number | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            trainerId: string;
            sourceId: string;
            amount: number;
        })[];
        summary: {
            totalEarned: number;
            totalPending: number;
            totalPaid: number;
        };
    }>;
    markCommissionPaid(id: string): Promise<{
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        };
    } & {
        month: number | null;
        year: number | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        trainerId: string;
        sourceId: string;
        amount: number;
    }>;
    createCommission(dto: CreateCommissionDto): Promise<{
        month: number | null;
        year: number | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        trainerId: string;
        sourceId: string;
        amount: number;
    }>;
    getLeaderboard(): Promise<{
        id: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
        completedSessionsThisMonth: number;
        revenueGenerated: number;
        clientCount: number;
    }[]>;
    getTrainers(compact?: string): Promise<{
        id: string;
        employeeId: string;
        firstName: string;
        lastName: string;
        email: string;
        mobile: string | null;
        profilePicture: string | null;
        status: string;
        designation: string;
        baseSalary: number;
        ptCommissionPercentage: number;
        activeClients: number;
        activePackages: number;
        totalSessions: number;
        completedSessions: number;
        totalCommissions: number;
    }[]>;
    createTrainer(body: any): Promise<{
        id: string;
        email: string;
        userId: string | null;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
        gender: string | null;
        dateOfBirth: Date | null;
        bloodGroup: string | null;
        maritalStatus: string | null;
        nationality: string | null;
        mobile: string | null;
        departmentId: string | null;
        designationId: string | null;
        employmentTypeId: string | null;
        joiningDate: Date;
        probationEnd: Date | null;
        confirmationDate: Date | null;
        managerId: string | null;
        workLocation: string | null;
        status: string;
        hashedPin: string | null;
    } | null>;
    updateTrainer(id: string, body: any): Promise<{
        id: string;
        email: string;
        userId: string | null;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
        gender: string | null;
        dateOfBirth: Date | null;
        bloodGroup: string | null;
        maritalStatus: string | null;
        nationality: string | null;
        mobile: string | null;
        departmentId: string | null;
        designationId: string | null;
        employmentTypeId: string | null;
        joiningDate: Date;
        probationEnd: Date | null;
        confirmationDate: Date | null;
        managerId: string | null;
        workLocation: string | null;
        status: string;
        hashedPin: string | null;
    }>;
    deleteTrainer(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getPtPackages(): Promise<({
        _count: {
            memberPackages: number;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        price: number;
        numberOfSessions: number;
    })[]>;
    createPtPackage(body: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        price: number;
        numberOfSessions: number;
    }>;
    deletePtPackage(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        price: number;
        numberOfSessions: number;
    }>;
    getAssignments(): Promise<({
        member: {
            id: string;
            firstName: string;
            lastName: string;
            mobile: string;
            memberId: string;
        };
        trainer: {
            id: string;
            employeeId: string;
            firstName: string;
            lastName: string;
        } | null;
        package: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            price: number;
            numberOfSessions: number;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        startDate: Date;
        trainerId: string | null;
        memberId: string;
        packageId: string;
        sessionsTotal: number;
        sessionsRemaining: number;
        preferredSlotStart: string | null;
        preferredSlotEnd: string | null;
        slotLocked: boolean;
        expiryDate: Date;
    })[]>;
    assignTrainerToMember(body: any): Promise<{
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        } | null;
        package: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            price: number;
            numberOfSessions: number;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        startDate: Date;
        trainerId: string | null;
        memberId: string;
        packageId: string;
        sessionsTotal: number;
        sessionsRemaining: number;
        preferredSlotStart: string | null;
        preferredSlotEnd: string | null;
        slotLocked: boolean;
        expiryDate: Date;
    }>;
    updateAssignmentSlot(req: {
        user?: {
            roles?: string[];
        };
    }, id: string, preferredSlotStart: string | null): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        startDate: Date;
        trainerId: string | null;
        memberId: string;
        packageId: string;
        sessionsTotal: number;
        sessionsRemaining: number;
        preferredSlotStart: string | null;
        preferredSlotEnd: string | null;
        slotLocked: boolean;
        expiryDate: Date;
    }>;
    toggleSlotLock(id: string, slotLocked: boolean): Promise<{
        member: {
            id: string;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            memberId: string;
            altMobile: string | null;
        };
        trainer: {
            id: string;
            email: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
        } | null;
        package: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            price: number;
            numberOfSessions: number;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        startDate: Date;
        trainerId: string | null;
        memberId: string;
        packageId: string;
        sessionsTotal: number;
        sessionsRemaining: number;
        preferredSlotStart: string | null;
        preferredSlotEnd: string | null;
        slotLocked: boolean;
        expiryDate: Date;
    }>;
    getAdminDailyActivities(date?: string, trainerId?: string): Promise<{
        date: string;
        trainerSummary: {
            trainerId: string;
            employeeCode: string;
            trainerName: string;
            mobile: string | null;
            activeClients: number;
            sessionsCompletedToday: number;
            clockIn: Date | null;
            clockOut: Date | null;
            workingHours: number;
            attendanceStatus: string;
        }[];
        activityLogs: {
            id: string;
            date: Date;
            startTime: string;
            endTime: string;
            duration: number;
            status: string;
            notes: string | null;
            trainerId: string;
            trainerName: string;
            trainerCode: string;
            memberId: string;
            memberName: string;
            memberCode: string;
        }[];
    }>;
}
