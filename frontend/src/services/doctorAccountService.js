import api from './api';

function authConfig(token, signal) {
    return {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        ...(signal ? { signal } : {}),
    };
}

const doctorAccountService = {
    /**
     * Retrieve doctor accounts that are not linked
     * to an existing doctor profile.
     */
    async getEligibleAccounts(token, params = {}, signal) {
        const response = await api.get(
            '/admin/doctor-accounts',
            {
                ...authConfig(token, signal),
                params,
            }
        );

        return response.data;
    },

    /**
     * Create a new doctor login account.
     */
    async createAccount(token, payload) {
        const response = await api.post(
            '/admin/doctor-accounts',
            payload,
            authConfig(token)
        );

        return response.data;
    },
};

export default doctorAccountService;