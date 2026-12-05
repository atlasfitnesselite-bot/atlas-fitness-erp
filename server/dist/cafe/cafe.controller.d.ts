import { CafeService } from './cafe.service';
export declare class CafeController {
    private readonly cafeService;
    constructor(cafeService: CafeService);
    getMenu(): Promise<({
        transactions: {
            id: string;
            createdAt: Date;
            notes: string | null;
            type: string;
            quantity: number;
            itemId: string;
            recordedBy: string | null;
        }[];
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        category: string;
        gstRate: number;
        stock: number;
        minStock: number;
        imageUrl: string | null;
        images: string[];
        isAvailable: boolean;
    })[]>;
    createMenuItem(data: any): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        category: string;
        gstRate: number;
        stock: number;
        minStock: number;
        imageUrl: string | null;
        images: string[];
        isAvailable: boolean;
    }>;
    updateMenuItem(id: string, data: any): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        category: string;
        gstRate: number;
        stock: number;
        minStock: number;
        imageUrl: string | null;
        images: string[];
        isAvailable: boolean;
    }>;
    getInventoryTransactions(): Promise<({
        item: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            price: number;
            category: string;
            gstRate: number;
            stock: number;
            minStock: number;
            imageUrl: string | null;
            images: string[];
            isAvailable: boolean;
        };
    } & {
        id: string;
        createdAt: Date;
        notes: string | null;
        type: string;
        quantity: number;
        itemId: string;
        recordedBy: string | null;
    })[]>;
    updateStock(data: {
        itemId: string;
        quantity: number;
        type: string;
        notes?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        type: string;
        quantity: number;
        itemId: string;
        recordedBy: string | null;
    }>;
    getSuppliers(): Promise<{
        id: string;
        email: string | null;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        category: string | null;
        status: string;
        address: string | null;
        contactName: string | null;
    }[]>;
    createSupplier(data: any): Promise<{
        id: string;
        email: string | null;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        category: string | null;
        status: string;
        address: string | null;
        contactName: string | null;
    }>;
    updateSupplier(id: string, data: any): Promise<{
        id: string;
        email: string | null;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        category: string | null;
        status: string;
        address: string | null;
        contactName: string | null;
    }>;
    getOrders(): Promise<({
        member: {
            id: string;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
        } | null;
        items: ({
            item: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                price: number;
                category: string;
                gstRate: number;
                stock: number;
                minStock: number;
                imageUrl: string | null;
                images: string[];
                isAvailable: boolean;
            };
        } & {
            id: string;
            amount: number;
            price: number;
            notes: string | null;
            gstRate: number;
            productName: string | null;
            quantity: number;
            itemId: string;
            orderId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        memberId: string | null;
        totalAmount: number;
        paidAmount: number;
        paymentMethod: string | null;
        status: string;
        gstAmount: number;
        cgst: number;
        sgst: number;
        discount: number;
        subtotal: number;
        prepTime: number | null;
        discountType: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
        orderNumber: string;
        paymentStatus: string;
        customerName: string | null;
        customerPhone: string | null;
        tableNumber: string | null;
    })[]>;
    getOrderById(id: string): Promise<{
        member: {
            id: string;
            email: string | null;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
        } | null;
        items: ({
            item: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                price: number;
                category: string;
                gstRate: number;
                stock: number;
                minStock: number;
                imageUrl: string | null;
                images: string[];
                isAvailable: boolean;
            };
        } & {
            id: string;
            amount: number;
            price: number;
            notes: string | null;
            gstRate: number;
            productName: string | null;
            quantity: number;
            itemId: string;
            orderId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        memberId: string | null;
        totalAmount: number;
        paidAmount: number;
        paymentMethod: string | null;
        status: string;
        gstAmount: number;
        cgst: number;
        sgst: number;
        discount: number;
        subtotal: number;
        prepTime: number | null;
        discountType: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
        orderNumber: string;
        paymentStatus: string;
        customerName: string | null;
        customerPhone: string | null;
        tableNumber: string | null;
    }>;
    createOrder(data: any): Promise<{
        items: {
            id: string;
            amount: number;
            price: number;
            notes: string | null;
            gstRate: number;
            productName: string | null;
            quantity: number;
            itemId: string;
            orderId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        memberId: string | null;
        totalAmount: number;
        paidAmount: number;
        paymentMethod: string | null;
        status: string;
        gstAmount: number;
        cgst: number;
        sgst: number;
        discount: number;
        subtotal: number;
        prepTime: number | null;
        discountType: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
        orderNumber: string;
        paymentStatus: string;
        customerName: string | null;
        customerPhone: string | null;
        tableNumber: string | null;
    }>;
    payOrder(id: string, data: {
        paymentMethod: string;
        amount?: number;
    }): Promise<{
        member: {
            id: string;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
        } | null;
        items: ({
            item: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                price: number;
                category: string;
                gstRate: number;
                stock: number;
                minStock: number;
                imageUrl: string | null;
                images: string[];
                isAvailable: boolean;
            };
        } & {
            id: string;
            amount: number;
            price: number;
            notes: string | null;
            gstRate: number;
            productName: string | null;
            quantity: number;
            itemId: string;
            orderId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        memberId: string | null;
        totalAmount: number;
        paidAmount: number;
        paymentMethod: string | null;
        status: string;
        gstAmount: number;
        cgst: number;
        sgst: number;
        discount: number;
        subtotal: number;
        prepTime: number | null;
        discountType: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
        orderNumber: string;
        paymentStatus: string;
        customerName: string | null;
        customerPhone: string | null;
        tableNumber: string | null;
    }>;
    createRazorpayOrder(id: string): Promise<{
        success: boolean;
        order: import("razorpay/dist/types/orders").Orders.RazorpayOrder;
        key: string;
    }>;
    verifyRazorpayPayment(id: string, body: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
    }): Promise<{
        success: boolean;
        order: {
            member: {
                id: string;
                memberId: string;
                firstName: string;
                lastName: string;
                mobile: string;
            } | null;
            items: ({
                item: {
                    id: string;
                    name: string;
                    createdAt: Date;
                    updatedAt: Date;
                    description: string | null;
                    price: number;
                    category: string;
                    gstRate: number;
                    stock: number;
                    minStock: number;
                    imageUrl: string | null;
                    images: string[];
                    isAvailable: boolean;
                };
            } & {
                id: string;
                amount: number;
                price: number;
                notes: string | null;
                gstRate: number;
                productName: string | null;
                quantity: number;
                itemId: string;
                orderId: string;
            })[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            memberId: string | null;
            totalAmount: number;
            paidAmount: number;
            paymentMethod: string | null;
            status: string;
            gstAmount: number;
            cgst: number;
            sgst: number;
            discount: number;
            subtotal: number;
            prepTime: number | null;
            discountType: string | null;
            razorpayOrderId: string | null;
            razorpayPaymentId: string | null;
            orderNumber: string;
            paymentStatus: string;
            customerName: string | null;
            customerPhone: string | null;
            tableNumber: string | null;
        };
    }>;
    updateOrderStatus(id: string, data: {
        status: string;
        prepTime?: number;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        memberId: string | null;
        totalAmount: number;
        paidAmount: number;
        paymentMethod: string | null;
        status: string;
        gstAmount: number;
        cgst: number;
        sgst: number;
        discount: number;
        subtotal: number;
        prepTime: number | null;
        discountType: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
        orderNumber: string;
        paymentStatus: string;
        customerName: string | null;
        customerPhone: string | null;
        tableNumber: string | null;
    }>;
    getReportsSummary(): Promise<{
        totalSalesToday: number;
        totalOrdersToday: number;
        topSellingItems: {
            name: string;
            quantity: number;
        }[];
    }>;
    submitChecklist(data: any): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        items: string;
        type: string;
        completedBy: string;
    }>;
    getChecklists(): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        items: string;
        type: string;
        completedBy: string;
    }[]>;
    submitPrepLog(data: any): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        expiryDate: Date | null;
        quantity: number;
        itemName: string;
        preparedBy: string;
    }>;
    getPrepLogs(): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        expiryDate: Date | null;
        quantity: number;
        itemName: string;
        preparedBy: string;
    }[]>;
    submitHygieneLog(data: any): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        notes: string | null;
        area: string;
        cleanedBy: string;
    }>;
    getHygieneLogs(): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        notes: string | null;
        area: string;
        cleanedBy: string;
    }[]>;
    getCafeExpenses(): Promise<({
        category: {
            id: string;
            name: string;
            description: string | null;
        };
        recordedBy: {
            id: string;
            name: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        amount: number;
        date: Date;
        categoryId: string;
        recordedById: string;
    })[]>;
    createCafeExpense(data: {
        amount: number;
        description: string;
        categoryName: string;
        recordedById: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        amount: number;
        date: Date;
        categoryId: string;
        recordedById: string;
    }>;
}
