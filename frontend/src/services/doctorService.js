import api from './api';

const authConfig = (token) => ({
    headers: {
        Authorization: `Bearer ${token}`,
    },
});

const doctorService = {
    async getPublicDoctors(params = {}, signal) {
        const response = await api.get('/doctors', {
            params,
            signal,
        });

        return response.data;
    },

    async getPublicDoctor(id, signal) {
        const response = await api.get(`/doctors/${id}`, {
            signal,
        });

        return response.data;
    },

    async getAdminDoctors(token, params = {}, signal) {
        const response = await api.get('/admin/doctors', {
            ...authConfig(token),
            params,
            signal,
        });

        return response.data;
    },

    async getAdminDoctor(token, id, signal) {
        const response = await api.get(
            `/admin/doctors/${id}`,
            {
                ...authConfig(token),
                signal,
            }
        );

        return response.data;
    },

    async createDoctor(token, payload) {
        const response = await api.post(
            '/admin/doctors',
            payload,
            authConfig(token)
        );

        return response.data;
    },

    async updateDoctor(token, id, payload) {
        const response = await api.patch(
            `/admin/doctors/${id}`,
            payload,
            authConfig(token)
        );

        return response.data;
    },

    async deactivateDoctor(token, id) {
        const response = await api.patch(
            `/admin/doctors/${id}/deactivate`,
            {},
            authConfig(token)
        );

        return response.data;
    },

    async reactivateDoctor(token, id) {
        const response = await api.patch(
            `/admin/doctors/${id}`,
            { is_active: true },
            authConfig(token)
        );

        return response.data;
    },

    async assignClinics(token, id, clinicIds) {
        const response = await api.put(
            `/admin/doctors/${id}/clinics`,
            { clinic_ids: clinicIds },
            authConfig(token)
        );

        return response.data;
    },

    async linkAccount(token, id, userId) {
        const response = await api.patch(
            `/admin/doctors/${id}/account`,
            { user_id: userId },
            authConfig(token)
        );

        return response.data;
    },

    async unlinkAccount(token, id) {
        return doctorService.linkAccount(token, id, null);
    },
};

export default doctorService;