import {
	NodeApiError,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestOptions,
	type JsonObject,
} from 'n8n-workflow';

const ACTOR_ID = 'nTmo65oRfyBSpWkmx';
const PAGE_SIZE = 1000;
const FINAL_STATUSES = ['SUCCEEDED', 'FAILED', 'TIMED-OUT', 'ABORTED'];

interface ActorRun {
	id: string;
	status: string;
	statusMessage?: string;
	defaultDatasetId: string;
}

async function request<T>(
	context: IExecuteFunctions,
	itemIndex: number,
	options: Pick<IHttpRequestOptions, 'method' | 'url' | 'qs' | 'body'>,
): Promise<T> {
	try {
		return (await context.helpers.httpRequestWithAuthentication.call(context, 'apifyApi', {
			...options,
			baseURL: 'https://api.apify.com',
			headers: {
				'x-apify-integration-platform': 'n8n',
				'x-apify-integration-app-id': 'eu-contract-awards-app',
			},
			json: true,
		})) as T;
	} catch (error) {
		throw new NodeApiError(context.getNode(), error as JsonObject, { itemIndex });
	}
}

/** Runs the Actor, waits until it ends and returns every row it saved. */
export async function fetchAwards(
	context: IExecuteFunctions,
	itemIndex: number,
	input: IDataObject,
): Promise<IDataObject[]> {
	let { data: run } = await request<{ data: ActorRun }>(context, itemIndex, {
		method: 'POST',
		url: `/v2/acts/${ACTOR_ID}/runs`,
		body: input,
	});

	while (!FINAL_STATUSES.includes(run.status)) {
		// Apify holds the request open until the run ends, for up to this many seconds.
		({ data: run } = await request<{ data: ActorRun }>(context, itemIndex, {
			method: 'GET',
			url: `/v2/actor-runs/${run.id}`,
			qs: { waitForFinish: 30 },
		}));
	}

	if (run.status !== 'SUCCEEDED') {
		throw new NodeOperationError(
			context.getNode(),
			run.statusMessage || `The Apify run ended with status ${run.status}`,
			{
				itemIndex,
				description: `Run details: https://console.apify.com/actors/runs/${run.id}`,
			},
		);
	}

	const rows: IDataObject[] = [];
	let page: IDataObject[];
	do {
		page = await request<IDataObject[]>(context, itemIndex, {
			method: 'GET',
			url: `/v2/datasets/${run.defaultDatasetId}/items`,
			qs: { format: 'json', offset: rows.length, limit: PAGE_SIZE },
		});
		rows.push(...page);
	} while (page.length === PAGE_SIZE);
	return rows;
}
