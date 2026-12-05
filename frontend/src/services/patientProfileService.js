import api from './api';

const PROFILE_ENDPOINT = '/patient/profile';

function authConfig(token, signal) {
    return {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        signal,
    };
}

const patientProfileService = {
    async getProfile(token, signal) {
        try {
            const response = await api.get(
                PROFILE_ENDPOINT,
                authConfig(token, signal)
            );

            return response.data.data;
        } catch (error) {
            if (
                error.response?.status === 404 &&
                error.response?.data?.data === null
            ) {
                return null;
            }

            throw error;
        }
    },

    async createProfile(token, patientData) {
        const response = await api.post(
            PROFILE_ENDPOINT,
            patientData,
            authConfig(token)
        );

        return response.data.data;
    },

    async updateProfile(token, patientData) {
        const response = await api.patch(
            PROFILE_ENDPOINT,
            patientData,
            authConfig(token)
        );

        return response.data.data;
    },
};

export default patientProfileService;
