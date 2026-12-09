import { ApiProblem } from './apiProblem.ts';

/**
 * The mock services' way of saying no: the same `ApiProblem` the API's answer turns into, with the API's own words,
 * so pages show the same message with or without the API. `field` is where the API would file it.
 */
export function refusal(status: number, message: string, field = 'generalErrors'): ApiProblem {
	return new ApiProblem(status, [message], `${status}: ${message}`, { [field]: [message] });
}
