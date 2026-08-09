import { ApolloClient, InMemoryCache, HttpLink, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';
import { useAuthStore } from '../store/authStore';

export const createApolloClient = () => {
  const httpLink = new HttpLink({
    uri: 'http://localhost:3001/graphql',
    fetch: (uri, options) => {
        const token = useAuthStore.getState().token;
        if (token) {
          options.headers = {
            ...options.headers,
            Authorization: `Bearer ${token}`,
          };
        }
        return fetch(uri, options);
      },
  });

  const wsLink = typeof window !== 'undefined'
    ? new GraphQLWsLink(
        createClient({
          url: 'ws://localhost:3001/graphql',
          connectionParams: () => {
            const token = useAuthStore.getState().token;
            return {
              Authorization: token ? `Bearer ${token}` : '',
            };
          },
        })
      )
    : null;

  const splitLink = typeof window !== 'undefined' && wsLink != null
    ? split(
        ({ query }) => {
          const definition = getMainDefinition(query);
          return (
            definition.kind === 'OperationDefinition' &&
            definition.operation === 'subscription'
          );
        },
        wsLink,
        httpLink
      )
    : httpLink;

  return new ApolloClient({
    link: splitLink,
    cache: new InMemoryCache(),
  });
};
