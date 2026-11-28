import api from './api';

const authConfig = (token, config = {}) => ({
    ...config,
    headers: {
        ...config.headers,
        Authorization: `Bearer ${token}`,
    },
});

const schedulingService = {
    // Retrieve paginated doctor schedules.
    async getSchedules(token, params = {}, signal) {
        const response = await api.get(
            '/admin/schedules',
            authConfig(token, { params, signal })
        );

        return response.data;
    },

    // Retrieve an individual schedule.
    async getSchedule(token, scheduleId, signal) {
        const response = await api.get(
            `/admin/schedules/${scheduleId}`,
            authConfig(token, { signal })
        );

        return response.data;
    },

    // Create a doctor working-hours schedule.
    async createSchedule(token, payload) {
        const response = await api.post(
            '/admin/schedules',
            payload,
            authConfig(token)
        );

        return response.data;
    },

    // Deactivate a schedule without deleting its history.
    async deactivateSchedule(token, scheduleId) {
        const response = await api.patch(
            `/admin/schedules/${scheduleId}/deactivate`,
            {},
            authConfig(token)
        );

        return response.data;
    },

    // Generate appointment slots for a selected date range.
    async generateSlots(token, scheduleId, payload) {
        const response = await api.post(
            `/admin/schedules/${scheduleId}/generate-slots`,
            payload,
            authConfig(token)
        );

        return response.data;
    },

    // Retrieve appointment slots with filters and pagination.
    async getAppointmentSlots(token, params = {}, signal) {
        const response = await api.get(
            '/admin/appointment-slots',
            authConfig(token, { params, signal })
        );

        return response.data;
    },

    // Block an available appointment slot.
    async blockSlot(token, slotId, reason) {
        const response = await api.patch(
            `/admin/appointment-slots/${slotId}/block`,
            { reason },
            authConfig(token)
        );

        return response.data;
    },

    // Restore a blocked appointment slot.
    async unblockSlot(token, slotId) {
        const response = await api.patch(
            `/admin/appointment-slots/${slotId}/unblock`,
            {},
            authConfig(token)
        );

        return response.data;
    },

    // Retrieve public availability for a doctor and clinic.
    async getPublicSlots(doctorId, clinicId, date, signal) {
        const response = await api.get(
            `/doctors/${doctorId}/slots`,
            {
                params: {
                    clinic_id: clinicId,
                    date,
                },
                signal,
            }
        );

        return response.data;
    },
};

export default schedulingService;