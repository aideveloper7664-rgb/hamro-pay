import { getCurrentPlan, upgradePlan as upgradePlanApi } from './plans.service';

export const getSubscription = async () => getCurrentPlan();
export const upgradePlan = async (plan: string, months = 1) => upgradePlanApi(plan, months);
