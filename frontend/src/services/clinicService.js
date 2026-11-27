import api from './api';

function authConfig(token, options = {}) {
    if (!token) {
        throw new Error('Authentication is required.');
    }

    return {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };
}

const clinicService = {
    async getPublicClinics(params = {}, signal) {
        const response = await api.get('/clinics', {
            params,
            signal,
        });

        return response.data;
    },

    async getPublicClinic(id) {
        const response = await api.get(`/clinics/${id}`);

        return response.data;
    },

    async getAdminClinics(token, params = {}, signal) {
        const response = await api.get(
            '/admin/clinics',
            authConfig(token, { params, signal })
        );

        return response.data;
    },

    async getAdminClinic(token, id) {
        const response = await api.get(
            `/admin/clinics/${id}`,
            authConfig(token)
        );

        return response.data;
    },

    async createClinic(token, clinicData) {
        const response = await api.post(
            '/admin/clinics',
            clinicData,
            authConfig(token)
        );

        return response.data;
    },

    async updateClinic(token, id, clinicData) {
        const response = await api.patch(
            `/admin/clinics/${id}`,
            clinicData,
            authConfig(token)
        );

        return response.data;
    },

    async deactivateClinic(token, id) {
        const response = await api.patch(
            `/admin/clinics/${id}/deactivate`,
            null,
            authConfig(token)
        );

        return response.data;
    },

    async reactivateClinic(token, id) {
        const response = await api.patch(
            `/admin/clinics/${id}`,
            { is_active: true },
            authConfig(token)
        );

        return response.data;
    },
};

export default clinicService;
