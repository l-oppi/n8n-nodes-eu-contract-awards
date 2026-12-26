import {
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';
import { fetchAwards } from './apify';
import { countries } from './countries';

const splitList = (value: unknown) =>
	String(value ?? '')
		.split(',')
		.map((part) => part.trim())
		.filter(Boolean);

/** The date picker returns a full timestamp, or a Luxon date when set by an expression. */
const toDay = (value: unknown) => String(value ?? '').slice(0, 10);

function buildInput(context: IExecuteFunctions, itemIndex: number): IDataObject {
	const filters = context.getNodeParameter('filters', itemIndex, {}) as IDataObject;
	const input: IDataObject = {
		buyerCountries: (filters.buyerCountries as string[]) ?? [],
		winnerCountries: (filters.winnerCountries as string[]) ?? [],
		cpvCodes: splitList(filters.cpvCodes),
		keywords: splitList(filters.keywords),
		maxResults: context.getNodeParameter('limit', itemIndex) as number,
	};
	if (filters.minAwardValue) input.minAwardValue = filters.minAwardValue;

	if (context.getNodeParameter('period', itemIndex) === 'lastDays') {
		input.daysBack = context.getNodeParameter('daysBack', itemIndex) as number;
		return input;
	}

	const from = toDay(context.getNodeParameter('publishedFrom', itemIndex));
	const to = toDay(context.getNodeParameter('publishedTo', itemIndex));
	for (const day of [from, to]) {
		if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
			throw new NodeOperationError(context.getNode(), `"${day}" is not a valid date`, {
				itemIndex,
				description: 'Use the format YYYY-MM-DD',
			});
		}
	}
	input.publishedFrom = from;
	input.publishedTo = to;
	return input;
}

export class EuContractAwards implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'EU Contract Awards (TED)',
		name: 'euContractAwards',
		icon: {
			light: 'file:../../icons/eu-contract-awards.svg',
			dark: 'file:../../icons/eu-contract-awards.dark.svg',
		},
		group: ['input'],
		version: 1,
		subtitle: 'Get many contract awards',
		description: 'Find out which companies win EU public contracts, from TED award notices',
		defaults: {
			name: 'EU Contract Awards',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'apifyApi', required: true }],
		properties: [
			{
				displayName:
					'Runs on your Apify account, which pays for each winner returned. Apify\'s free plan includes monthly credit. <a href="https://apify.com/dduck/eu-contract-awards/pricing" target="_blank">See the price</a>.',
				name: 'costNotice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [{ name: 'Contract Award', value: 'contractAward' }],
				default: 'contractAward',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['contractAward'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many contract awards',
						description: 'Get the companies that won contracts, one item per winner',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Published',
				name: 'period',
				type: 'options',
				options: [
					{ name: 'In the Last Days', value: 'lastDays' },
					{ name: 'Between Dates', value: 'dates' },
				],
				required: true,
				default: 'lastDays',
				description: 'When the award notice was published in TED',
			},
			{
				displayName: 'Days',
				name: 'daysBack',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 3650, numberPrecision: 0 },
				required: true,
				default: 7,
				displayOptions: { show: { period: ['lastDays'] } },
				description: 'How many days back to look. For a daily schedule, use 1.',
			},
			{
				displayName: 'From',
				name: 'publishedFrom',
				type: 'dateTime',
				typeOptions: { dateOnly: true },
				required: true,
				default: '',
				displayOptions: { show: { period: ['dates'] } },
				description: 'First day. Award notices with full winner details exist from 2024 onwards.',
			},
			{
				displayName: 'To',
				name: 'publishedTo',
				type: 'dateTime',
				typeOptions: { dateOnly: true },
				required: true,
				default: '',
				displayOptions: { show: { period: ['dates'] } },
				description: 'Last day',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100000, numberPrecision: 0 },
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				options: [
					{
						displayName: 'Buyer Countries',
						name: 'buyerCountries',
						type: 'multiOptions',
						options: countries,
						default: [],
						description: 'Countries of the public buyers. Leave empty for all.',
					},
					{
						displayName: 'Industry (CPV Codes)',
						name: 'cpvCodes',
						type: 'string',
						default: '',
						placeholder: 'e.g. 72, 48',
						description:
							'EU procurement categories, 2 to 8 digits, separated by commas. 72 is IT services, 45 is construction, 33 is medical equipment. Leave empty for all.',
					},
					{
						displayName: 'Keywords',
						name: 'keywords',
						type: 'string',
						default: '',
						placeholder: 'e.g. cloud, Software',
						description:
							'Find notices that contain any of these words or phrases, separated by commas, in the language of the notice',
					},
					{
						displayName: 'Minimum Contract Value',
						name: 'minAwardValue',
						type: 'number',
						typeOptions: { minValue: 0, numberPrecision: 0 },
						default: 0,
						description:
							'Leave out awards below this value, in the currency of the notice. Awards with no published value are left out too.',
					},
					{
						displayName: 'Winner Countries',
						name: 'winnerCountries',
						type: 'multiOptions',
						options: countries,
						default: [],
						description:
							'Only winners based in these countries. Winners whose country is not certain are left out.',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < this.getInputData().length; i++) {
			try {
				const rows = await fetchAwards(this, i, buildInput(this, i));
				for (const json of rows) returnData.push({ json, pairedItem: { item: i } });
			} catch (error) {
				if (!this.continueOnFail()) {
					throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
				}
				returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
			}
		}

		return [returnData];
	}
}
