import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5004/api',
});

api.interceptors.request.use(
    (config) => {
        const url = config.url || '';

        // Public routes do not require login
        const isPublicRoute =
            url.includes('/auth/login') ||
            url.includes('/auth/forgot-password') ||
            url.includes('/auth/reset-password') ||
            url.includes('/reset-password');

        if (isPublicRoute) {
            return config;
        }

        let tenantId = sessionStorage.getItem('tenant_id');
        if (!tenantId || tenantId === 'undefined' || tenantId === 'null') {
            try {
                const user = JSON.parse(sessionStorage.getItem('user') || '{}');
                tenantId = user?.tenant_id;
                if (tenantId) {
                    sessionStorage.setItem('tenant_id', String(tenantId));
                }
            } catch (e) {
                console.error('Error parsing user from sessionStorage', e);
            }
        }

        if (tenantId && tenantId !== 'undefined' && tenantId !== 'null') {
            config.headers['X-Tenant-ID'] = String(tenantId);
        }

        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url || '';

        const isPublicUrl =
            url.includes('/auth/login') ||
            url.includes('/auth/forgot-password') ||
            url.includes('/auth/reset-password') ||
            url.includes('/reset-password');

        // If session expired, clear session.
        // Do NOT redirect with window.location.href here.
        if (
            !isPublicUrl &&
            (error.response?.status === 401 ||
             error.response?.status === 403)
        ) {
            sessionStorage.removeItem('isLoggedIn');
            sessionStorage.removeItem('tenant_id');
        }

        return Promise.reject(error);
    }
);

export default api;